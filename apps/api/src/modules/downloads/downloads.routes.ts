import type { FastifyPluginAsync } from "fastify";
import crypto from "node:crypto";
import { CreateDownloadTokenRequestSchema, CreateArchiveJobRequestSchema } from "@instasave/schemas";
import { downloadsService } from "./downloads.service.js";
import { db } from "../../db/client.js";
import { TokenSecurityError } from "../../security/token-service.js";
import { ProviderError } from "../providers/rapidapi-provider.js";

export const downloadsRoutes: FastifyPluginAsync = async (fastify) => {
  // Create short-lived download token
  fastify.post("/downloads", async (request, reply) => {
    const requestId = `req_${crypto.randomBytes(6).toString("hex")}`;
    const parseResult = CreateDownloadTokenRequestSchema.safeParse(request.body);

    if (!parseResult.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "INVALID_REQUEST",
          message: parseResult.error.errors[0]?.message || "Noto'g'ri so'rov parametrlari",
        },
        requestId,
      });
    }

    try {
      const token = downloadsService.createDownloadToken(
        parseResult.data.mediaId,
        parseResult.data.itemId,
        parseResult.data.accessToken
      );

      return reply.send({
        success: true,
        data: {
          downloadUrl: `/api/v1/downloads/${token}`,
          expiresAt: new Date(Date.now() + 300 * 1000).toISOString(),
        },
        requestId,
      });
    } catch (err: any) {
      return reply.status(403).send({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: err.message || "Yuklab olishga ruxsat berilmadi",
        },
        requestId,
      });
    }
  });

  // Stream media file
  fastify.get<{ Params: { token: string } }>("/downloads/:token", async (request, reply) => {
    const abortController = new AbortController();
    request.raw.on("close", () => {
      abortController.abort();
    });

    try {
      const result = await downloadsService.getDownloadStream(request.params.token, abortController.signal);

      // Record download metric
      db.recordDownloadEvent(result.mediaId, result.itemId, result.sizeBytes || 0);

      reply.header("Content-Type", result.mimeType);
      reply.header("Content-Disposition", result.contentDisposition);
      reply.header("X-Content-Type-Options", "nosniff");
      if (result.sizeBytes) {
        reply.header("Content-Length", result.sizeBytes.toString());
      }

      return reply.send(result.stream);
    } catch (err: any) {
      if (err instanceof TokenSecurityError) {
        return reply.status(410).send({
          success: false,
          error: {
            code: err.code,
            message: err.message,
          },
        });
      }

      if (err instanceof ProviderError) {
        return reply.status(err.statusCode).send({
          success: false,
          error: {
            code: err.code,
            message: err.message,
          },
        });
      }

      return reply.status(500).send({
        success: false,
        error: {
          code: "DOWNLOAD_ERROR",
          message: err.message || "Faylni uzatishda xatolik yuz berdi",
        },
      });
    }
  });

  // Create ZIP archive
  fastify.post("/downloads/archive", async (request, reply) => {
    const requestId = `req_${crypto.randomBytes(6).toString("hex")}`;
    const parseResult = CreateArchiveJobRequestSchema.safeParse(request.body);

    if (!parseResult.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "INVALID_REQUEST",
          message: "MediaId va accessToken kiritilishi shart",
        },
        requestId,
      });
    }

    try {
      const jobId = downloadsService.createArchiveJob(parseResult.data.mediaId, parseResult.data.accessToken);

      return reply.send({
        success: true,
        data: {
          jobId,
          archiveUrl: `/api/v1/downloads/archive/${jobId}`,
          expiresAt: new Date(Date.now() + 300 * 1000).toISOString(),
        },
        requestId,
      });
    } catch (err: any) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "ARCHIVE_ERROR",
          message: err.message,
        },
        requestId,
      });
    }
  });

  // Stream ZIP archive
  fastify.get<{ Params: { jobId: string } }>("/downloads/archive/:jobId", async (request, reply) => {
    const abortController = new AbortController();
    request.raw.on("close", () => {
      abortController.abort();
    });

    try {
      const archiveStream = await downloadsService.createZipArchiveStream(
        request.params.jobId,
        abortController.signal
      );

      reply.header("Content-Type", "application/zip");
      reply.header(
        "Content-Disposition",
        `attachment; filename="instasave_archive_${request.params.jobId}.zip"`
      );
      reply.header("X-Content-Type-Options", "nosniff");

      return reply.send(archiveStream);
    } catch (err: any) {
      return reply.status(404).send({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: err.message || "Arxiv topilmadi yoki muddati tugagan",
        },
      });
    }
  });
};
