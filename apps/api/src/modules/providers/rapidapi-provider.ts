import { Readable } from "node:stream";
import crypto from "node:crypto";
import type { MediaItem, MediaProvider, ResolvedMedia, MediaSourceType } from "@instasave/contracts";
import { env } from "../../config/env.js";
import { logger } from "../../observability/logger.js";
import { verifyHostSafe } from "../../security/ssrf-protection.js";

export class RapidApiMediaProvider implements MediaProvider {
  public readonly name = "rapidapi";
  private apiKey: string;
  private apiHost: string;

  constructor(apiKey: string = env.MEDIA_PROVIDER_API_KEY, apiHost: string = env.MEDIA_PROVIDER_API_HOST) {
    this.apiKey = apiKey;
    this.apiHost = apiHost || "instagram-downloader-download-instagram-videos-stories.p.rapidapi.com";
  }

  async resolveMedia(url: URL): Promise<ResolvedMedia> {
    if (!this.apiKey) {
      throw new Error("RapidAPI API kaliti sozlanmagan (MEDIA_PROVIDER_API_KEY bo'sh)");
    }

    const endpoint = `https://${this.apiHost}/index?url=${encodeURIComponent(url.toString())}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), env.RESOLVE_TIMEOUT_MS);

    try {
      const response = await fetch(endpoint, {
        method: "GET",
        headers: {
          "x-rapidapi-key": this.apiKey,
          "x-rapidapi-host": this.apiHost,
        },
        signal: controller.signal,
      });

      if (response.status === 429) {
        throw new Error("Tashqi provayder so'rov limiti (rate limit) tugagan");
      }

      if (!response.ok) {
        throw new Error(`Provayder xatolik qaytardi: HTTP ${response.status}`);
      }

      const raw = await response.json() as any;
      return this.normalizeResponse(raw, url);
    } catch (err: any) {
      logger.error({ err, url: url.toString() }, "RapidAPI provider resolution failed");
      throw err;
    } finally {
      clearTimeout(timeoutId);
    }
  }

  private normalizeResponse(raw: any, sourceUrl: URL): ResolvedMedia {
    const mediaId = `med_${crypto.randomBytes(8).toString("hex")}`;
    const accessToken = `tok_${crypto.randomBytes(16).toString("hex")}`;
    const expiresAt = new Date(Date.now() + env.MEDIA_RESULT_TTL_SECONDS * 1000).toISOString();

    const mediaList = raw.media || raw.data || (Array.isArray(raw) ? raw : [raw]);
    const items: MediaItem[] = [];

    let index = 1;
    for (const entry of mediaList) {
      const downloadUrl = entry.downloadUrl || entry.url || entry.video_url || entry.image_url;
      if (!downloadUrl) continue;

      const isVideo = Boolean(entry.isVideo || entry.video_url || (entry.type && entry.type.includes("video")));
      const type = isVideo ? "video" : "image";
      const mimeType = isVideo ? "video/mp4" : "image/jpeg";
      const ext = isVideo ? "mp4" : "jpg";

      items.push({
        id: `item_${crypto.randomBytes(6).toString("hex")}_${index}`,
        type,
        mimeType,
        filename: `instasave_${index}.${ext}`,
        downloadAvailable: true,
        thumbnailUrl: entry.thumbnail || entry.thumb || entry.image_url,
        originalUrl: downloadUrl,
        sizeBytes: entry.size || undefined,
      });
      index++;
    }

    if (items.length === 0) {
      throw new Error("Provayder javobida yaroqli media fayllar topilmadi");
    }

    let sourceType: MediaSourceType = "post";
    if (items.length > 1) {
      sourceType = "carousel";
    } else if (items[0].type === "video") {
      sourceType = "reel";
    }

    return {
      id: mediaId,
      provider: this.name,
      sourceType,
      items,
      accessToken,
      expiresAt,
      caption: raw.caption || raw.title || "",
      author: raw.author ? {
        username: raw.author.username,
        fullName: raw.author.fullName,
        avatarUrl: raw.author.avatar,
      } : undefined,
    };
  }

  async getDownloadStream(
    item: MediaItem,
    signal: AbortSignal
  ): Promise<{
    stream: NodeJS.ReadableStream;
    mimeType: string;
    sizeBytes?: number;
  }> {
    if (!item.originalUrl) {
      throw new Error("Media manbasi mavjud emas");
    }

    // SSRF verification before streaming from external CDN
    const targetUrl = new URL(item.originalUrl);
    await verifyHostSafe(targetUrl.hostname);

    const response = await fetch(item.originalUrl, { signal });
    if (!response.ok || !response.body) {
      throw new Error(`Media faylini yuklab olish muvaffaqiyatsiz bo'ldi: HTTP ${response.status}`);
    }

    const reader = response.body.getReader();
    const nodeStream = new Readable({
      async read() {
        try {
          const { done, value } = await reader.read();
          if (done) {
            this.push(null);
          } else {
            this.push(Buffer.from(value));
          }
        } catch (err) {
          this.destroy(err as Error);
        }
      },
    });

    const contentLength = response.headers.get("content-length");
    const sizeBytes = contentLength ? parseInt(contentLength, 10) : item.sizeBytes;

    return {
      stream: nodeStream,
      mimeType: item.mimeType,
      sizeBytes,
    };
  }
}
