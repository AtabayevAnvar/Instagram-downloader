import crypto from "node:crypto";
import { validateAndParseInstagramUrl } from "../../security/url-validator.js";
import { providerRegistry } from "../providers/provider.registry.js";
import { db } from "../../db/client.js";
import { logger } from "../../observability/logger.js";
import type { ResolvedMedia } from "@instasave/contracts";

export class MediaService {
  async resolve(rawUrl: string): Promise<ResolvedMedia> {
    const parsed = validateAndParseInstagramUrl(rawUrl);

    // Check if URL is blocked
    const blockedJson = db.appSettings.get("blockedUrls")?.value || "[]";
    const blockedList: string[] = JSON.parse(blockedJson);
    if (blockedList.some((b) => parsed.normalizedUrl.includes(b))) {
      throw new Error("Ushbu media kontenti so'rovga binoan bloklangan");
    }

    const provider = providerRegistry.getProvider();
    logger.info({ url: parsed.normalizedUrl, provider: provider.name }, "Resolving Instagram media");

    const resolved = await provider.resolveMedia(new URL(parsed.normalizedUrl));

    // Save job into database
    db.saveMediaJob(
      {
        id: resolved.id,
        original_url: rawUrl,
        normalized_url: parsed.normalizedUrl,
        provider: resolved.provider,
        status: "resolved",
        media_type: resolved.sourceType,
        access_token: resolved.accessToken,
        created_at: new Date(),
        expires_at: new Date(resolved.expiresAt),
      },
      resolved.items.map((it) => ({
        id: it.id,
        media_job_id: resolved.id,
        type: it.type,
        mime_type: it.mimeType,
        size_bytes: it.sizeBytes,
        filename: it.filename,
        thumbnail_url: it.thumbnailUrl,
        download_source_url: it.originalUrl,
        created_at: new Date(),
      }))
    );

    return resolved;
  }

  getJob(mediaId: string) {
    const job = db.getMediaJob(mediaId);
    if (!job) return null;
    const items = db.getMediaItems(mediaId);
    return { job, items };
  }
}

export const mediaService = new MediaService();
