import type { FastifyPluginAsync } from "fastify";
import crypto from "node:crypto";
import { ResolveMediaRequestSchema } from "@instasave/schemas";
import { mediaService } from "./media.service.js";
import { ProviderError } from "../providers/rapidapi-provider.js";
import { UrlValidationError } from "../../security/url-validator.js";

export const mediaRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post("/media/resolve", async (request, reply) => {
    const requestId = `req_${crypto.randomBytes(6).toString("hex")}`;
    const parseResult = ResolveMediaRequestSchema.safeParse(request.body);

    if (!parseResult.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "INVALID_URL",
          message: parseResult.error.errors[0]?.message || "Noto'g'ri URL",
        },
        requestId,
      });
    }

    try {
      const resolved = await mediaService.resolve(parseResult.data.url);
      return reply.send({
        success: true,
        data: resolved,
        requestId,
      });
    } catch (err: any) {
      if (err instanceof UrlValidationError) {
        const statusCode =
          err.code === "UNSUPPORTED_TYPE" ? 422 : err.code === "NOT_FOUND" ? 404 : 400;
        return reply.status(statusCode).send({
          success: false,
          error: {
            code: err.code,
            message: err.message,
          },
          requestId,
        });
      }

      if (err instanceof ProviderError) {
        return reply.status(err.statusCode).send({
          success: false,
          error: {
            code: err.code,
            message: err.message,
          },
          requestId,
        });
      }

      const isNotFound = err.message?.includes("topilmadi") || err.message?.includes("not found");
      const isRateLimit = err.message?.includes("rate limit") || err.message?.includes("limiti");
      const statusCode = isNotFound ? 404 : isRateLimit ? 429 : 502;

      return reply.status(statusCode).send({
        success: false,
        error: {
          code: isNotFound ? "NOT_FOUND" : isRateLimit ? "RATE_LIMIT" : "PROVIDER_ERROR",
          message: err.message || "Media yechishda xatolik yuz berdi",
        },
        requestId,
      });
    }
  });

  fastify.get<{ Params: { id: string } }>("/media/:id", async (request, reply) => {
    const requestId = `req_${crypto.randomBytes(6).toString("hex")}`;
    const found = mediaService.getJob(request.params.id);

    if (!found) {
      return reply.status(404).send({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Media topilmadi yoki muddati tugagan",
        },
        requestId,
      });
    }

    return reply.send({
      success: true,
      data: found.job,
      requestId,
    });
  });

  fastify.get<{ Params: { id: string } }>("/media/:id/items", async (request, reply) => {
    const requestId = `req_${crypto.randomBytes(6).toString("hex")}`;
    const found = mediaService.getJob(request.params.id);

    if (!found) {
      return reply.status(404).send({
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Media topilmadi yoki muddati tugagan",
        },
        requestId,
      });
    }

    return reply.send({
      success: true,
      data: found.items,
      requestId,
    });
  });
};
