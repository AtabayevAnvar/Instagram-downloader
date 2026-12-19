import { Readable } from "node:stream";
import crypto from "node:crypto";
import type { MediaItem, MediaProvider, ResolvedMedia, MediaSourceType } from "@instasave/contracts";
import { env } from "../../config/env.js";
import { logger } from "../../observability/logger.js";
import { verifyHostSafe } from "../../security/ssrf-protection.js";

export class ProviderError extends Error {
  constructor(
    message: string,
    public readonly code: string = "PROVIDER_ERROR",
    public readonly statusCode: number = 502
  ) {
    super(message);
    this.name = "ProviderError";
  }
}

export class RapidApiMediaProvider implements MediaProvider {
  public readonly name = "rapidapi";
  private apiKey: string;
  private apiHost: string;
  private apiPath: string;

  constructor(
    apiKey: string = env.MEDIA_PROVIDER_API_KEY,
    apiHost: string = env.MEDIA_PROVIDER_API_HOST,
    apiPath: string = env.MEDIA_PROVIDER_API_PATH
  ) {
    this.apiKey = apiKey;
    this.apiHost = apiHost || "instagram-downloader-download-instagram-videos-stories1.p.rapidapi.com";
    this.apiPath = apiPath || this.inferDefaultPath(this.apiHost);
  }

  private inferDefaultPath(host: string): string {
    const normalized = host.toLowerCase();
    if (normalized.includes("stories1.p.rapidapi.com")) {
      return "/fetch";
    }
    if (normalized.includes("instagram-downloader-download-instagram-videos-stories.p.rapidapi.com")) {
      return "/index";
    }
    if (normalized.includes("instagram-api")) {
      return "/instagram";
    }
    return "/fetch";
  }

  async resolveMedia(url: URL): Promise<ResolvedMedia> {
    if (!this.apiKey) {
      throw new ProviderError(
        "RapidAPI API kaliti sozlanmagan (MEDIA_PROVIDER_API_KEY bo'sh)",
        "PROVIDER_UNAVAILABLE",
        503
      );
    }

    const cleanPath = this.apiPath.startsWith("/") ? this.apiPath : `/${this.apiPath}`;
    const endpoint = `https://${this.apiHost}${cleanPath}?url=${encodeURIComponent(url.toString())}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), env.RESOLVE_TIMEOUT_MS);

    try {
      const response = await fetch(endpoint, {
        method: "GET",
        headers: {
          "x-rapidapi-key": this.apiKey,
          "x-rapidapi-host": this.apiHost,
          Accept: "application/json",
        },
        signal: controller.signal,
      });

      if (response.status === 403) {
        const errJson = (await response.json().catch(() => ({}))) as any;
        if (errJson?.message?.toLowerCase().includes("subscribed")) {
          throw new ProviderError(
            "RapidAPI akkauntingiz ushbu API'ga obuna bo'lmagan. RapidAPI sahifasida 'Subscribe' (Free) tugmasini bosing.",
            "PROVIDER_UNAVAILABLE",
            503
          );
        }
        throw new ProviderError("RapidAPI kaliti yoki ruxsati rad etildi", "PROVIDER_UNAVAILABLE", 503);
      }

      if (response.status === 429) {
        throw new ProviderError("So'rovlar limiti tugadi. Keyinroq urinib ko'ring", "RATE_LIMIT", 429);
      }

      const raw = (await response.json().catch(() => null)) as any;

      if (!response.ok || (raw && raw.ok === false)) {
        const detail = String(raw?.detail || raw?.error || raw?.message || "").toLowerCase();
        if (
          response.status === 404 ||
          detail.includes("fetch.failed") ||
          detail.includes("not found") ||
          detail.includes("private") ||
          detail.includes("unavailable")
        ) {
          throw new ProviderError(
            "Media mavjud emas, o'chirilgan yoki profil yopiq (private)",
            "NOT_FOUND",
            404
          );
        }
        if (response.status >= 500) {
          throw new ProviderError(
            "Media provayder vaqtincha ishlamayapti. Keyinroq urinib ko'ring",
            "PROVIDER_UNAVAILABLE",
            503
          );
        }
        throw new ProviderError(
          `Provayder so'rovni bajara olmadi (HTTP ${response.status})`,
          "PROVIDER_ERROR",
          502
        );
      }

      if (!raw) {
        throw new ProviderError("Provayder noto'g'ri javob qaytardi", "PROVIDER_ERROR", 502);
      }

      return this.normalizeResponse(raw, url);
    } catch (err: any) {
      if (err instanceof ProviderError) {
        throw err;
      }
      if (err?.name === "AbortError") {
        throw new ProviderError(
          "Manba vaqtida javob bermadi. Keyinroq urinib ko'ring",
          "TIMEOUT",
          504
        );
      }
      logger.error({ err, url: url.toString() }, "RapidAPI provider resolution failed");
      throw new ProviderError(
        "Media provayder bilan aloqa o'rnatib bo'lmadi",
        "PROVIDER_ERROR",
        502
      );
    } finally {
      clearTimeout(timeoutId);
    }
  }

  public normalizeResponse(raw: any, sourceUrl: URL): ResolvedMedia {
    const mediaId = `med_${crypto.randomBytes(8).toString("hex")}`;
    const accessToken = `tok_${crypto.randomBytes(16).toString("hex")}`;
    const expiresAt = new Date(Date.now() + env.MEDIA_RESULT_TTL_SECONDS * 1000).toISOString();

    let mediaList: any[] = [];
    if (Array.isArray(raw)) {
      mediaList = raw;
    } else if (Array.isArray(raw.medias)) {
      mediaList = raw.medias;
    } else if (Array.isArray(raw.items)) {
      mediaList = raw.items;
    } else if (Array.isArray(raw.result)) {
      mediaList = raw.result;
    } else if (Array.isArray(raw.media)) {
      mediaList = raw.media;
    } else if (Array.isArray(raw.data)) {
      mediaList = raw.data;
    } else if (Array.isArray(raw.links)) {
      mediaList = raw.links;
    } else if (raw.download_url || raw.downloadUrl || raw.url || raw.video_url || raw.image_url) {
      mediaList = [raw];
    } else if (raw.result && typeof raw.result === "object") {
      mediaList = Array.isArray(raw.result.media) ? raw.result.media : [raw.result];
    } else if (raw.data && typeof raw.data === "object") {
      mediaList = Array.isArray(raw.data.media) ? raw.data.media : [raw.data];
    }

    const defaultThumb =
      raw.thumbnails?.max ||
      raw.thumbnails?.high ||
      raw.thumbnails?.low ||
      raw.thumbnail ||
      raw.thumb ||
      raw.thumbnail_url ||
      raw.cover;

    const items: MediaItem[] = [];
    let index = 1;

    for (const entry of mediaList) {
      if (!entry || typeof entry !== "object") continue;

      const downloadUrl =
        entry.download_url ||
        entry.downloadUrl ||
        entry.video_url ||
        entry.url ||
        entry.image_url ||
        entry.src ||
        entry.link;

      if (!downloadUrl || typeof downloadUrl !== "string") continue;

      const entryTypeStr = String(entry.type || entry.media_type || raw.type || "").toLowerCase();
      const isVideo = Boolean(
        entry.isVideo ||
          entry.is_video ||
          entry.video_url ||
          entryTypeStr.includes("video") ||
          entryTypeStr.includes("reel") ||
          downloadUrl.toLowerCase().includes(".mp4") ||
          String(entry.filename || "").toLowerCase().endsWith(".mp4")
      );

      const type = isVideo ? "video" : "image";
      const mimeType = isVideo ? "video/mp4" : "image/jpeg";
      const ext = isVideo ? "mp4" : "jpg";
      const shortcode = sourceUrl.pathname.split("/").filter(Boolean)[1] || "media";

      const thumbUrl =
        entry.thumbnails?.max ||
        entry.thumbnails?.low ||
        entry.thumbnail ||
        entry.thumb ||
        entry.thumbnail_url ||
        entry.image_url ||
        defaultThumb ||
        (type === "image" ? downloadUrl : undefined);

      items.push({
        id: `item_${crypto.randomBytes(6).toString("hex")}_${index}`,
        type,
        mimeType,
        filename: entry.filename || `instasave_${shortcode}_${index}.${ext}`,
        downloadAvailable: true,
        thumbnailUrl: typeof thumbUrl === "string" ? thumbUrl : undefined,
        originalUrl: downloadUrl,
        sizeBytes: typeof entry.size === "number" ? entry.size : entry.sizeBytes || undefined,
      });
      index++;
    }

    if (items.length === 0) {
      throw new ProviderError(
        "Provayder javobida yaroqli media fayllar topilmadi",
        "NOT_FOUND",
        404
      );
    }

    let sourceType: MediaSourceType = "post";
    if (sourceUrl.pathname.startsWith("/stories/")) {
      sourceType = "story";
    } else if (items.length > 1) {
      sourceType = "carousel";
    } else if (items[0].type === "video") {
      sourceType = "reel";
    }

    const authorObj = raw.author || raw.owner || raw.user;
    const username = authorObj?.username || raw.author_name || raw.username;
    const fullName = authorObj?.fullName || authorObj?.full_name || authorObj?.name || username;
    const avatarUrl = authorObj?.avatar || authorObj?.avatarUrl || authorObj?.profile_pic_url || raw.author_avatar;

    return {
      id: mediaId,
      provider: this.name,
      sourceType,
      items,
      accessToken,
      expiresAt,
      caption: raw.caption || raw.title || raw.text || raw.description || "",
      author: username || fullName ? { username, fullName, avatarUrl } : undefined,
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
      throw new ProviderError("Media manbasi mavjud emas", "NOT_FOUND", 404);
    }

    // SSRF verification before streaming from external CDN
    const targetUrl = new URL(item.originalUrl);
    if (targetUrl.protocol !== "https:") {
      throw new ProviderError("Faqat HTTPS media manbalari ruxsat etiladi", "INVALID_MEDIA_SOURCE", 502);
    }
    await verifyHostSafe(targetUrl.hostname);

    const response = await fetch(item.originalUrl, {
      signal,
      redirect: "follow",
    });

    if (response.url) {
      const finalUrl = new URL(response.url);
      if (finalUrl.protocol !== "https:") {
        throw new ProviderError("Xavfsiz bo'lmagan redirect manzili", "INVALID_MEDIA_SOURCE", 502);
      }
      await verifyHostSafe(finalUrl.hostname);
    }

    if (!response.ok || !response.body) {
      throw new ProviderError(
        `Media faylini yuklab olish muvaffaqiyatsiz bo'ldi: HTTP ${response.status}`,
        "DOWNLOAD_ERROR",
        502
      );
    }

    const contentLengthHeader = response.headers.get("content-length");
    const sizeBytes = contentLengthHeader ? parseInt(contentLengthHeader, 10) : item.sizeBytes;
    if (sizeBytes && sizeBytes > env.MAX_MEDIA_SIZE_BYTES) {
      throw new ProviderError("Fayl hajmi belgilangan limitdan oshib ketdi", "FILE_TOO_LARGE", 413);
    }

    let streamedBytes = 0;
    const maxBytes = env.MAX_MEDIA_SIZE_BYTES;
    const reader = response.body.getReader();

    const nodeStream = new Readable({
      async read() {
        try {
          const { done, value } = await reader.read();
          if (done) {
            this.push(null);
            return;
          }
          streamedBytes += value.byteLength;
          if (streamedBytes > maxBytes) {
            await reader.cancel();
            this.destroy(new ProviderError("Fayl hajmi limitdan oshdi", "FILE_TOO_LARGE", 413));
            return;
          }
          this.push(Buffer.from(value));
        } catch (err) {
          this.destroy(err as Error);
        }
      },
    });

    return {
      stream: nodeStream,
      mimeType: item.mimeType,
      sizeBytes,
    };
  }
}
