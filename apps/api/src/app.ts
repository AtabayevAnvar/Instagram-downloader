import Fastify from "fastify";
import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import crypto from "node:crypto";

import { env } from "./config/env.js";
import { logger } from "./observability/logger.js";
import { healthRoutes } from "./routes/health.routes.js";
import { mediaRoutes } from "./modules/media/media.routes.js";
import { downloadsRoutes } from "./modules/downloads/downloads.routes.js";
import { reportsRoutes } from "./modules/reports/reports.routes.js";
import { adminRoutes } from "./modules/admin/admin.routes.js";
import { telegramRoutes } from "./modules/telegram/telegram.routes.js";

export async function buildApp() {
  const app = Fastify({
    logger: false, // We use custom structured pino logger
    bodyLimit: 16 * 1024, // 16 KB request body limit
    maxParamLength: 2048, // Support up to 2048 characters according to specification Section 12
    disableRequestLogging: true,
  });

  // CORS (supports comma-separated origins in WEB_BASE_URL for Vercel prod/preview)
  const allowedOrigins = env.WEB_BASE_URL.split(",")
    .map((o) => o.trim().replace(/\/+$/, ""))
    .filter(Boolean);
  if (env.NODE_ENV !== "production" && !allowedOrigins.includes("http://localhost:3000")) {
    allowedOrigins.push("http://localhost:3000");
  }

  await app.register(cors, {
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  });

  // Security Headers (Helmet)
  await app.register(helmet, {
    contentSecurityPolicy: env.NODE_ENV === "production",
    crossOriginEmbedderPolicy: false,
  });

  // Cookie parsing for admin sessions
  await app.register(cookie, {
    secret: env.ADMIN_SESSION_SECRET,
  });

  // Rate Limiting
  await app.register(rateLimit, {
    max: env.RATE_LIMIT_MAX_REQUESTS,
    timeWindow: env.RATE_LIMIT_WINDOW_SECONDS * 1000,
    allowList: ["127.0.0.1", "localhost"],
    errorResponseBuilder: () => ({
      success: false,
      error: {
        code: "RATE_LIMIT_EXCEEDED",
        message: "So'rovlar limiti tugadi. Keyinroq urinib ko'ring",
      },
      requestId: `req_${crypto.randomBytes(6).toString("hex")}`,
    }),
  });

  // OpenAPI / Swagger Documentation
  await app.register(swagger, {
    openapi: {
      info: {
        title: "InstaSave API",
        description: "Instagram Media Downloader high-performance API",
        version: "1.0.0",
      },
      servers: [{ url: "/api/v1" }],
    },
  });

  await app.register(swaggerUi, {
    routePrefix: "/docs",
  });

  // Register Routes under /api/v1
  await app.register(
    async (api) => {
      await api.register(healthRoutes);
      await api.register(mediaRoutes);
      await api.register(downloadsRoutes);
      await api.register(reportsRoutes);
      await api.register(adminRoutes);
      await api.register(telegramRoutes);
    },
    { prefix: "/api/v1" }
  );

  // Global Error Handler
  app.setErrorHandler((error, request, reply) => {
    const requestId = `req_${crypto.randomBytes(6).toString("hex")}`;
    logger.error({ err: error, requestId, url: request.url }, "Unhandled error");

    const statusCode = error.statusCode || 500;
    const isClientError = statusCode >= 400 && statusCode < 500;

    return reply.status(statusCode).send({
      success: false,
      error: {
        code: error.code || (isClientError ? "BAD_REQUEST" : "INTERNAL_SERVER_ERROR"),
        message: isClientError ? error.message : "Ichki server xatoligi yuz berdi",
      },
      requestId,
    });
  });

  return app;
}
