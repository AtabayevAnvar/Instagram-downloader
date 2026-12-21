import type { FastifyPluginAsync } from "fastify";
import crypto from "node:crypto";
import { env } from "../../config/env.js";
import { logger } from "../../observability/logger.js";
import { telegramBotService } from "./telegram.service.js";
import type { TelegramUpdate } from "./telegram.client.js";

function verifySecretToken(headerValue?: string): boolean {
  if (!env.TELEGRAM_WEBHOOK_SECRET) return true;
  if (!headerValue) return false;
  const a = Buffer.from(headerValue);
  const b = Buffer.from(env.TELEGRAM_WEBHOOK_SECRET);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export const telegramRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/telegram/status", async (_request, reply) => {
    return reply.send({
      success: true,
      data: {
        configured: Boolean(env.TELEGRAM_BOT_TOKEN),
        enabled: telegramBotService.isEnabled() && env.TELEGRAM_BOT_MODE !== "off",
        mode: env.TELEGRAM_BOT_MODE,
      },
    });
  });

  fastify.post("/telegram/webhook", async (request, reply) => {
    if (!telegramBotService.isEnabled() || env.TELEGRAM_BOT_MODE !== "webhook") {
      return reply.status(404).send({ ok: false, error: "Telegram webhook is not enabled" });
    }

    const secretHeader = request.headers["x-telegram-bot-api-secret-token"];
    if (!verifySecretToken(typeof secretHeader === "string" ? secretHeader : undefined)) {
      return reply.status(403).send({ ok: false, error: "Invalid webhook secret" });
    }

    const update = request.body as TelegramUpdate;
    if (update && typeof update.update_id === "number") {
      void telegramBotService.handleUpdate(update).catch((err) => {
        logger.error({ err: err?.message, updateId: update.update_id }, "Telegram webhook processing failed");
      });
    }

    return reply.status(200).send({ ok: true });
  });
};
