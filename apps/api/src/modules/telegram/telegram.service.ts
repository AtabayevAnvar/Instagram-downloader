import type { MediaItem, ResolvedMedia } from "@instasave/contracts";
import { env } from "../../config/env.js";
import { logger } from "../../observability/logger.js";
import { db } from "../../db/client.js";
import { mediaService } from "../media/media.service.js";
import { downloadsService } from "../downloads/downloads.service.js";
import { providerRegistry } from "../providers/provider.registry.js";
import { ProviderError } from "../providers/rapidapi-provider.js";
import { UrlValidationError } from "../../security/url-validator.js";
import {
  TelegramApiError,
  TelegramBotClient,
  type MediaGroupItem,
  type ReplyMarkup,
  type TelegramUpdate,
} from "./telegram.client.js";

const INSTAGRAM_URL_REGEX =
  /https?:\/\/(?:[a-z0-9-]+\.)?(?:instagram\.com|instagr\.am)\/[^\s<>"')]+/i;

const MAX_TELEGRAM_CAPTION = 1024;
const MAX_TELEGRAM_UPLOAD_BYTES = 48 * 1024 * 1024; // Safe under Telegram Bot API 50 MB limit
const MEDIA_GROUP_MAX = 10;

export function extractInstagramUrl(text: string): string | null {
  if (!text) return null;
  const match = text.match(INSTAGRAM_URL_REGEX);
  if (!match) return null;
  // Normalize http:// to https:// and strip trailing punctuation
  const cleaned = match[0].replace(/[.,;!?)]+$/, "").replace(/^http:\/\//i, "https://");
  return cleaned;
}

function truncateCaption(text: string | undefined, max = MAX_TELEGRAM_CAPTION): string | undefined {
  if (!text) return undefined;
  const trimmed = text.trim();
  if (!trimmed) return undefined;
  return trimmed.length > max ? `${trimmed.slice(0, max - 3)}...` : trimmed;
}

function getPublicWebUrl(): string | null {
  const candidates = env.WEB_BASE_URL.split(",")
    .map((s) => s.trim().replace(/\/+$/, ""))
    .filter((s) => s.startsWith("https://"));
  return candidates[0] || null;
}

function getPublicApiUrl(): string | null {
  const url = env.API_BASE_URL.trim().replace(/\/+$/, "");
  return url.startsWith("https://") ? url : null;
}

function buildWebButton(isPrivateChat = true): ReplyMarkup | undefined {
  const webUrl = getPublicWebUrl();
  if (!webUrl) return undefined;
  const appUrl = `${webUrl}/uz`;
  if (isPrivateChat) {
    return {
      inline_keyboard: [[{ text: "📱 Mini App'ni ochish", web_app: { url: appUrl } }]],
    };
  }
  return {
    inline_keyboard: [[{ text: "🌐 InstaSave sayti", url: appUrl }]],
  };
}

function buildDownloadButton(
  mediaId: string,
  itemId: string,
  accessToken: string,
  isPrivateChat = true
): ReplyMarkup | undefined {
  const apiBase = getPublicApiUrl();
  if (!apiBase) return buildWebButton(isPrivateChat);
  try {
    const token = downloadsService.createDownloadToken(mediaId, itemId, accessToken);
    const buttons: ReplyMarkup["inline_keyboard"] = [
      [{ text: "⬇️ Yuklab olish", url: `${apiBase}/api/v1/downloads/${token}` }],
    ];
    const webUrl = getPublicWebUrl();
    if (webUrl) {
      const appUrl = `${webUrl}/uz`;
      buttons.push([
        isPrivateChat
          ? { text: "📱 Mini App'ni ochish", web_app: { url: appUrl } }
          : { text: "🌐 InstaSave sayti", url: appUrl },
      ]);
    }
    return { inline_keyboard: buttons };
  } catch {
    return buildWebButton(isPrivateChat);
  }
}

async function readItemBuffer(providerName: string, item: MediaItem): Promise<Buffer | null> {
  if (item.sizeBytes && item.sizeBytes > MAX_TELEGRAM_UPLOAD_BYTES) {
    return null;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);
  try {
    const provider = providerRegistry.getProvider(providerName);
    const { stream, sizeBytes } = await provider.getDownloadStream(item, controller.signal);
    if (sizeBytes && sizeBytes > MAX_TELEGRAM_UPLOAD_BYTES) {
      return null;
    }

    const chunks: Buffer[] = [];
    let total = 0;
    for await (const chunk of stream) {
      const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
      total += buf.byteLength;
      if (total > MAX_TELEGRAM_UPLOAD_BYTES) {
        controller.abort();
        return null;
      }
      chunks.push(buf);
    }
    return Buffer.concat(chunks);
  } catch (err: any) {
    logger.warn({ err: err?.message, itemId: item.id }, "Failed to buffer media for Telegram fallback");
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export interface BotDependencies {
  resolveMedia: (url: string) => Promise<ResolvedMedia>;
  recordDownload: (mediaId: string, itemId: string, bytes: number) => void;
  downloadBuffer: (providerName: string, item: MediaItem) => Promise<Buffer | null>;
}

const defaultDeps: BotDependencies = {
  resolveMedia: (url) => mediaService.resolve(url),
  recordDownload: (mediaId, itemId, bytes) => db.recordDownloadEvent(mediaId, itemId, bytes),
  downloadBuffer: readItemBuffer,
};

export class TelegramBotService {
  private pollingActive = false;
  private pollingAbort: AbortController | null = null;
  private offset = 0;

  constructor(
    private readonly client: TelegramBotClient | null,
    private readonly deps: BotDependencies = defaultDeps
  ) {}

  public isEnabled(): boolean {
    return this.client !== null;
  }

  public async handleUpdate(update: TelegramUpdate): Promise<void> {
    if (!this.client) return;
    const message = update.message;
    if (!message?.chat?.id) return;

    const chatId = message.chat.id;
    const isPrivateChat = message.chat.type === "private";
    const text = (message.text || message.caption || "").trim();

    if (!text) return;

    if (text === "/start" || text.startsWith("/start ")) {
      await this.client.sendMessage(
        chatId,
        [
          "Assalomu alaykum! 👋",
          "Men InstaSave botman — Instagram'dan Reels, Rasm va Karusellarni tez yuklab beraman.",
          "",
          "Shunchaki Instagram havolasini yuboring:",
          "• https://www.instagram.com/reel/...",
          "• https://www.instagram.com/p/...",
          "• https://www.instagram.com/share/...",
          "",
          "Yoki pastdagi tugma orqali Mini App'ni oching 👇",
        ].join("\n"),
        { replyMarkup: buildWebButton(isPrivateChat) }
      );
      return;
    }

    if (text === "/app" || text.startsWith("/app@")) {
      const markup = buildWebButton(isPrivateChat);
      await this.client.sendMessage(
        chatId,
        markup
          ? "InstaSave Mini App'ni ochish uchun tugmani bosing 👇"
          : "Mini App manzili (WEB_BASE_URL) hali HTTPS sifatida sozlanmagan.",
        { replyMarkup: markup }
      );
      return;
    }

    if (text === "/help" || text.startsWith("/help@")) {
      await this.client.sendMessage(
        chatId,
        [
          "📌 Qo'llab-quvvatlanadigan havolalar:",
          "• Instagram Reels (/reel/...)",
          "• Instagram Post / Rasm (/p/...)",
          "• Karusel (bir nechta rasm/video)",
          "• Share havolalari (/share/...)",
          "",
          "Buyruqlar: /start, /app, /help",
          "Eslatma: Yopiq (private) akkauntlar va o'chirilgan postlarni yuklab bo'lmaydi.",
        ].join("\n"),
        { replyMarkup: buildWebButton(isPrivateChat) }
      );
      return;
    }

    const instagramUrl = extractInstagramUrl(text);
    if (!instagramUrl) {
      await this.client.sendMessage(
        chatId,
        "Iltimos, to'g'ri Instagram havolasini yuboring (Reels, Post, Karusel yoki /share/).",
        { replyToMessageId: message.message_id }
      );
      return;
    }

    await this.client.sendChatAction(chatId, "upload_video");
    const statusMsg = await this.client
      .sendMessage(chatId, "⏳ Yuklanmoqda, biroz kuting...", {
        replyToMessageId: message.message_id,
      })
      .catch(() => null);

    try {
      const resolved = await this.deps.resolveMedia(instagramUrl);
      await this.sendResolvedMedia(chatId, resolved, isPrivateChat);
    } catch (err: any) {
      const userMessage = this.formatErrorMessage(err);
      await this.client.sendMessage(chatId, userMessage, {
        replyToMessageId: message.message_id,
      });
    } finally {
      if (statusMsg?.message_id) {
        await this.client.deleteMessage(chatId, statusMsg.message_id);
      }
    }
  }

  private async sendResolvedMedia(
    chatId: number,
    resolved: ResolvedMedia,
    isPrivateChat = true
  ): Promise<void> {
    if (!this.client) return;
    const items = resolved.items;
    if (items.length === 0) {
      await this.client.sendMessage(chatId, "Media fayllar topilmadi.");
      return;
    }

    const caption = truncateCaption(resolved.caption);

    if (items.length === 1) {
      await this.sendSingleItem(chatId, resolved, items[0], caption, isPrivateChat);
      return;
    }

    // Send carousels in Telegram media group chunks of up to 10 items
    let sentViaGroup = true;
    for (let i = 0; i < items.length; i += MEDIA_GROUP_MAX) {
      const chunk = items.slice(i, i + MEDIA_GROUP_MAX);
      const group: MediaGroupItem[] = chunk
        .filter((it) => Boolean(it.originalUrl))
        .map((it, idx) => ({
          type: it.type === "video" ? "video" : "photo",
          media: it.originalUrl!,
          ...(i === 0 && idx === 0 && caption ? { caption } : {}),
          ...(it.type === "video" ? { supports_streaming: true } : {}),
        }));

      if (group.length < 2) {
        sentViaGroup = false;
        break;
      }

      try {
        await this.client.sendMediaGroup(chatId, group);
        for (const it of chunk) {
          this.deps.recordDownload(resolved.id, it.id, it.sizeBytes || 0);
        }
      } catch (err: any) {
        logger.warn({ err: err?.message, mediaId: resolved.id }, "Telegram sendMediaGroup failed, falling back to individual sends");
        sentViaGroup = false;
        break;
      }
    }

    if (!sentViaGroup) {
      for (let i = 0; i < items.length; i++) {
        await this.sendSingleItem(
          chatId,
          resolved,
          items[i],
          i === 0 ? caption : undefined,
          isPrivateChat
        );
      }
    }
  }

  private async sendSingleItem(
    chatId: number,
    resolved: ResolvedMedia,
    item: MediaItem,
    caption?: string,
    isPrivateChat = true
  ): Promise<void> {
    if (!this.client) return;
    const replyMarkup = buildWebButton(isPrivateChat);

    if (item.originalUrl) {
      try {
        if (item.type === "video") {
          await this.client.sendVideoByUrl(chatId, item.originalUrl, caption, replyMarkup);
        } else {
          await this.client.sendPhotoByUrl(chatId, item.originalUrl, caption, replyMarkup);
        }
        this.deps.recordDownload(resolved.id, item.id, item.sizeBytes || 0);
        return;
      } catch (err: any) {
        logger.info(
          { err: err?.message, itemId: item.id, type: item.type },
          "Telegram URL send failed, trying binary buffer upload"
        );
      }
    }

    const buffer = await this.deps.downloadBuffer(resolved.provider, item);
    if (buffer) {
      try {
        if (item.type === "video") {
          await this.client.sendVideoBuffer(
            chatId,
            buffer,
            item.filename,
            item.mimeType,
            caption,
            replyMarkup
          );
        } else {
          await this.client.sendPhotoBuffer(
            chatId,
            buffer,
            item.filename,
            item.mimeType,
            caption,
            replyMarkup
          );
        }
        this.deps.recordDownload(resolved.id, item.id, buffer.byteLength);
        return;
      } catch (err: any) {
        logger.warn({ err: err?.message, itemId: item.id }, "Telegram buffer upload failed");
      }
    }

    await this.client.sendMessage(
      chatId,
      "Faylni Telegram orqali yuborib bo'lmadi (hajmi katta yoki manba cheklangan). Quyidagi tugma orqali yuklab oling:",
      { replyMarkup: buildDownloadButton(resolved.id, item.id, resolved.accessToken, isPrivateChat) }
    );
  }

  private formatErrorMessage(err: any): string {
    if (err instanceof UrlValidationError) {
      if (err.code === "NOT_FOUND") {
        return "❌ Media topilmadi, o'chirilgan yoki profil yopiq (private).";
      }
      return `⚠️ ${err.message}`;
    }

    if (err instanceof ProviderError) {
      switch (err.code) {
        case "NOT_FOUND":
        case "CONTENT_BLOCKED":
          return "❌ Media mavjud emas, o'chirilgan yoki profil yopiq (private).";
        case "RATE_LIMIT":
          return "⏳ So'rovlar limiti tugadi. Birozdan keyin qayta urinib ko'ring.";
        case "TIMEOUT":
          return "⌛ Instagram javob berishga ulgurmadi. Yana bir bor urinib ko'ring.";
        case "UNSUPPORTED_TYPE":
          return "⚠️ Ushbu havola turi hozircha qo'llab-quvvatlanmaydi (faqat ochiq Reels, Post, Karusel).";
        default:
          return `❌ ${err.message}`;
      }
    }

    return "❌ Xatolik yuz berdi. Keyinroq qayta urinib ko'ring.";
  }

  public async startPolling(): Promise<void> {
    if (!this.client || this.pollingActive) return;

    this.pollingActive = true;
    this.pollingAbort = new AbortController();

    try {
      await this.client.deleteWebhook(false);
    } catch (err: any) {
      if (err instanceof TelegramApiError && err.statusCode === 401) {
        logger.error("Telegram bot token is invalid (401 Unauthorized). Polling stopped.");
        this.pollingActive = false;
        return;
      }
      logger.warn({ err: err?.message }, "Failed to clear Telegram webhook before polling");
    }

    logger.info("🤖 Telegram bot polling started");
    await this.configureBotUi();

    void this.runPollingLoop();
  }

  private async configureBotUi(): Promise<void> {
    if (!this.client) return;
    await this.client
      .setMyCommands([
        { command: "start", description: "Botni boshlash" },
        { command: "app", description: "InstaSave Mini App'ni ochish" },
        { command: "help", description: "Yordam va qo'llanma" },
      ])
      .catch((err) => {
        logger.warn({ err: err?.message }, "Failed to register Telegram bot commands");
      });

    const webUrl = getPublicWebUrl();
    if (webUrl) {
      await this.client.setChatMenuButton(`${webUrl}/uz`, "InstaSave").catch((err) => {
        logger.warn({ err: err?.message }, "Failed to set Telegram Mini App menu button");
      });
      logger.info({ webAppUrl: `${webUrl}/uz` }, "📱 Telegram Mini App menu button configured");
    }
  }

  private async runPollingLoop(): Promise<void> {
    while (this.pollingActive && this.client) {
      try {
        const updates = await this.client.getUpdates(
          this.offset,
          25,
          this.pollingAbort?.signal
        );

        for (const update of updates) {
          this.offset = update.update_id + 1;
          void this.handleUpdate(update).catch((err) => {
            logger.error({ err: err?.message, updateId: update.update_id }, "Telegram update handler failed");
          });
        }
      } catch (err: any) {
        if (!this.pollingActive || err?.name === "AbortError") {
          break;
        }
        if (err instanceof TelegramApiError && err.statusCode === 401) {
          logger.error("Telegram bot token rejected (401 Unauthorized). Stopping polling.");
          this.pollingActive = false;
          break;
        }
        if (err instanceof TelegramApiError && err.statusCode === 409) {
          // Brief overlap during zero-downtime Render redeploys
          logger.warn("Telegram getUpdates conflict (409); retrying in 5s...");
          await sleep(5000);
          continue;
        }
        logger.warn({ err: err?.message }, "Telegram polling error; retrying in 3s...");
        await sleep(3000);
      }
    }
  }

  public async setupWebhook(): Promise<void> {
    if (!this.client) return;
    const apiBase = getPublicApiUrl();
    if (!apiBase) {
      logger.warn("TELEGRAM_BOT_MODE=webhook requires HTTPS API_BASE_URL; webhook not registered.");
      return;
    }
    const webhookUrl = `${apiBase}/api/v1/telegram/webhook`;
    await this.client.setWebhook(webhookUrl, env.TELEGRAM_WEBHOOK_SECRET || undefined);
    await this.configureBotUi();
    logger.info({ webhookUrl }, "🤖 Telegram bot webhook registered");
  }

  public stop(): void {
    this.pollingActive = false;
    this.pollingAbort?.abort();
    this.pollingAbort = null;
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const telegramBotClient = env.TELEGRAM_BOT_TOKEN
  ? new TelegramBotClient(env.TELEGRAM_BOT_TOKEN)
  : null;

export const telegramBotService = new TelegramBotService(telegramBotClient);
