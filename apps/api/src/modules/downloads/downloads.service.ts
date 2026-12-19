import crypto from "node:crypto";
import { tokenService } from "../../security/token-service.js";
import { db } from "../../db/client.js";
import { providerRegistry } from "../providers/provider.registry.js";
import { buildContentDisposition } from "../../security/sanitizer.js";
import type { MediaItem } from "@instasave/contracts";
import archiver from "archiver";

export class DownloadsService {
  createDownloadToken(mediaId: string, itemId: string, accessToken: string): string {
    const job = db.getMediaJob(mediaId);
    if (!job) {
      throw new Error("Media sessiyasi topilmadi yoki muddati tugagan");
    }

    if (job.access_token !== accessToken) {
      throw new Error("Noto'g'ri avtorizatsiya tokeni");
    }

    const item = db.findMediaItem(mediaId, itemId);
    if (!item) {
      throw new Error("Media elementi topilmadi");
    }

    return tokenService.generateDownloadToken(mediaId, itemId);
  }

  async getDownloadStream(token: string, signal: AbortSignal) {
    const payload = tokenService.verifyDownloadToken(token);
    const job = db.getMediaJob(payload.mediaId);
    const itemRecord = db.findMediaItem(payload.mediaId, payload.itemId);

    if (!job || !itemRecord) {
      throw new Error("Yuklab olinayotgan fayl topilmadi yoki muddati tugagan");
    }

    const mediaItem: MediaItem = {
      id: itemRecord.id,
      type: itemRecord.type,
      mimeType: itemRecord.mime_type,
      filename: itemRecord.filename,
      sizeBytes: itemRecord.size_bytes,
      downloadAvailable: true,
      originalUrl: itemRecord.download_source_url,
      thumbnailUrl: itemRecord.thumbnail_url,
    };

    const provider = providerRegistry.getProvider(job.provider);
    const streamResult = await provider.getDownloadStream(mediaItem, signal);

    const contentDisposition = buildContentDisposition(itemRecord.filename);

    return {
      stream: streamResult.stream,
      mimeType: streamResult.mimeType,
      sizeBytes: streamResult.sizeBytes,
      contentDisposition,
      mediaId: payload.mediaId,
      itemId: payload.itemId,
    };
  }

  createArchiveJob(mediaId: string, accessToken: string): string {
    const job = db.getMediaJob(mediaId);
    if (!job || job.access_token !== accessToken) {
      throw new Error("Media sessiyasi topilmadi yoki ruxsat yo'q");
    }

    const items = db.getMediaItems(mediaId);
    if (items.length === 0) {
      throw new Error("Arxivlash uchun media elementlari topilmadi");
    }

    const archiveJobId = `arc_${crypto.randomBytes(8).toString("hex")}`;
    db.archiveJobs.set(archiveJobId, {
      id: archiveJobId,
      media_job_id: mediaId,
      status: "completed",
      item_count: items.length,
      expires_at: new Date(Date.now() + 300 * 1000),
      created_at: new Date(),
    });

    return archiveJobId;
  }

  async createZipArchiveStream(archiveJobId: string, signal: AbortSignal) {
    const archiveRecord = db.archiveJobs.get(archiveJobId);
    if (!archiveRecord || new Date() > archiveRecord.expires_at) {
      db.archiveJobs.delete(archiveJobId);
      throw new Error("Arxiv topilmadi yoki muddati tugagan");
    }

    const job = db.getMediaJob(archiveRecord.media_job_id);
    const items = db.getMediaItems(archiveRecord.media_job_id);
    const archive = archiver("zip", { zlib: { level: 6 } });

    const provider = providerRegistry.getProvider(job?.provider);

    // Add each item safely
    let index = 1;
    for (const itemRecord of items) {
      const mediaItem: MediaItem = {
        id: itemRecord.id,
        type: itemRecord.type,
        mimeType: itemRecord.mime_type,
        filename: itemRecord.filename,
        sizeBytes: itemRecord.size_bytes,
        downloadAvailable: true,
        originalUrl: itemRecord.download_source_url,
        thumbnailUrl: itemRecord.thumbnail_url,
      };

      try {
        const { stream } = await provider.getDownloadStream(mediaItem, signal);
        const ext = itemRecord.type === "video" ? "mp4" : "jpg";
        // Safe relative filename: no path traversal possible
        const zipEntryName = `instasave_${index}_${mediaItem.id.slice(-6)}.${ext}`;
        archive.append(stream as any, { name: zipEntryName });
      } catch (e) {
        // Continue if single item fails
      }
      index++;
    }

    archive.finalize();
    return archive;
  }
}

export const downloadsService = new DownloadsService();
