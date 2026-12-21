import { validateAndParseInstagramUrl, resolveShareRedirectUrl } from "../../security/url-validator.js";
import { providerRegistry } from "../providers/provider.registry.js";
import { ProviderError } from "../providers/rapidapi-provider.js";
import { db } from "../../db/client.js";
import { logger } from "../../observability/logger.js";
import type { ResolvedMedia } from "@instasave/contracts";

const MAX_CAROUSEL_ITEMS = 20;

export class MediaService {
  // Coalesce concurrent resolve requests for the same URL (Spec Section 12)
  private inflightResolves: Map<string, Promise<ResolvedMedia>> = new Map();

  async resolve(rawUrl: string): Promise<ResolvedMedia> {
    let parsed = validateAndParseInstagramUrl(rawUrl);

    // Resolve Instagram /share/... links to canonical /p/, /reel/, /tv/, or /stories/ URLs
    if (parsed.normalizedUrl.includes("/share/")) {
      parsed = await resolveShareRedirectUrl(parsed);
    }

    // Check Stories feature flag (Spec FR-010)
    if (parsed.mediaType === "story") {
      const storiesVal = db.appSettings.get("storiesEnabled")?.value;
      const storiesEnabled = storiesVal === "true";
      if (!storiesEnabled) {
        throw new ProviderError(
          "Instagram Stories yuklab olish hozircha yoqilmagan",
          "UNSUPPORTED_TYPE",
          422
        );
      }
    }

    // Check if URL is blocked (DMCA / Copyright takedown)
    const blockedJson = db.appSettings.get("blockedUrls")?.value || "[]";
    let blockedList: string[] = [];
    try {
      blockedList = JSON.parse(blockedJson);
    } catch {
      blockedList = [];
    }
    if (blockedList.some((b) => b && parsed.normalizedUrl.includes(b))) {
      throw new ProviderError("Ushbu media kontenti so'rovga binoan bloklangan", "CONTENT_BLOCKED", 404);
    }

    const existingPromise = this.inflightResolves.get(parsed.normalizedUrl);
    if (existingPromise) {
      logger.info({ url: parsed.normalizedUrl }, "Joining in-flight media resolve request");
      return existingPromise;
    }

    const resolveTask = this.performResolve(rawUrl, parsed.normalizedUrl).finally(() => {
      this.inflightResolves.delete(parsed.normalizedUrl);
    });

    this.inflightResolves.set(parsed.normalizedUrl, resolveTask);
    return resolveTask;
  }

  private async performResolve(rawUrl: string, normalizedUrl: string): Promise<ResolvedMedia> {
    const provider = providerRegistry.getProvider();
    logger.info({ url: normalizedUrl, provider: provider.name }, "Resolving Instagram media");

    const resolved = await provider.resolveMedia(new URL(normalizedUrl));

    // Enforce carousel item limit (Spec Section 12: max 20 items)
    const boundedItems = resolved.items.slice(0, MAX_CAROUSEL_ITEMS);
    const boundedResolved: ResolvedMedia = {
      ...resolved,
      items: boundedItems,
    };

    // Save job into database
    db.saveMediaJob(
      {
        id: boundedResolved.id,
        original_url: rawUrl,
        normalized_url: normalizedUrl,
        provider: boundedResolved.provider,
        status: "resolved",
        media_type: boundedResolved.sourceType,
        access_token: boundedResolved.accessToken,
        created_at: new Date(),
        expires_at: new Date(boundedResolved.expiresAt),
      },
      boundedItems.map((it) => ({
        id: it.id,
        media_job_id: boundedResolved.id,
        type: it.type,
        mime_type: it.mimeType,
        size_bytes: it.sizeBytes,
        filename: it.filename,
        thumbnail_url: it.thumbnailUrl,
        download_source_url: it.originalUrl,
        created_at: new Date(),
      }))
    );

    return boundedResolved;
  }

  getJob(mediaId: string) {
    const job = db.getMediaJob(mediaId);
    if (!job) return null;
    const items = db.getMediaItems(mediaId);
    return { job, items };
  }
}

export const mediaService = new MediaService();
