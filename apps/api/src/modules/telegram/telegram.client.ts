import { logger } from "../../observability/logger.js";

export interface TelegramUser {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  username?: string;
}

export interface TelegramChat {
  id: number;
  type: "private" | "group" | "supergroup" | "channel";
}

export interface TelegramMessage {
  message_id: number;
  from?: TelegramUser;
  chat: TelegramChat;
  text?: string;
  caption?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
}

export interface InlineKeyboardButton {
  text: string;
  url?: string;
  web_app?: { url: string };
}

export interface ReplyMarkup {
  inline_keyboard: InlineKeyboardButton[][];
}

export interface MediaGroupItem {
  type: "photo" | "video";
  media: string;
  caption?: string;
  supports_streaming?: boolean;
}

export class TelegramApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly errorCode?: number
  ) {
    super(message);
    this.name = "TelegramApiError";
  }
}

export class TelegramBotClient {
  private readonly baseUrl: string;

  constructor(private readonly token: string) {
    this.baseUrl = `https://api.telegram.org/bot${token}`;
  }

  public async call<T = any>(
    method: string,
    payload?: Record<string, any>,
    signal?: AbortSignal
  ): Promise<T> {
    const res = await fetch(`${this.baseUrl}/${method}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: payload ? JSON.stringify(payload) : undefined,
      signal,
    });

    const json = (await res.json().catch(() => null)) as {
      ok: boolean;
      result?: T;
      description?: string;
      error_code?: number;
    } | null;

    if (!res.ok || !json?.ok) {
      throw new TelegramApiError(
        json?.description || `Telegram API error (HTTP ${res.status})`,
        res.status,
        json?.error_code
      );
    }

    return json.result as T;
  }

  private async uploadMultipart<T = any>(
    method: string,
    fields: Record<string, string | number | boolean | undefined>,
    fileField: string,
    buffer: Buffer,
    filename: string,
    mimeType: string
  ): Promise<T> {
    const form = new FormData();
    for (const [key, val] of Object.entries(fields)) {
      if (val !== undefined) {
        form.append(key, String(val));
      }
    }
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    form.append(fileField, blob, filename);

    const res = await fetch(`${this.baseUrl}/${method}`, {
      method: "POST",
      body: form,
    });

    const json = (await res.json().catch(() => null)) as {
      ok: boolean;
      result?: T;
      description?: string;
      error_code?: number;
    } | null;

    if (!res.ok || !json?.ok) {
      throw new TelegramApiError(
        json?.description || `Telegram upload error (HTTP ${res.status})`,
        res.status,
        json?.error_code
      );
    }

    return json.result as T;
  }

  async getUpdates(offset: number, timeoutSec = 25, signal?: AbortSignal): Promise<TelegramUpdate[]> {
    return this.call<TelegramUpdate[]>(
      "getUpdates",
      {
        offset,
        timeout: timeoutSec,
        allowed_updates: ["message"],
      },
      signal
    );
  }

  async deleteWebhook(dropPendingUpdates = false): Promise<boolean> {
    return this.call<boolean>("deleteWebhook", {
      drop_pending_updates: dropPendingUpdates,
    });
  }

  async setWebhook(url: string, secretToken?: string): Promise<boolean> {
    return this.call<boolean>("setWebhook", {
      url,
      ...(secretToken ? { secret_token: secretToken } : {}),
      allowed_updates: ["message"],
    });
  }

  async setMyCommands(commands: { command: string; description: string }[]): Promise<boolean> {
    return this.call<boolean>("setMyCommands", { commands });
  }

  async setChatMenuButton(webAppUrl: string, text = "InstaSave"): Promise<boolean> {
    return this.call<boolean>("setChatMenuButton", {
      menu_button: {
        type: "web_app",
        text,
        web_app: { url: webAppUrl },
      },
    });
  }

  async sendChatAction(chatId: number, action: "typing" | "upload_photo" | "upload_video"): Promise<void> {
    await this.call("sendChatAction", { chat_id: chatId, action }).catch((err) => {
      logger.debug({ err: err?.message }, "Failed to send Telegram chat action");
    });
  }

  async sendMessage(
    chatId: number,
    text: string,
    options?: {
      replyToMessageId?: number;
      replyMarkup?: ReplyMarkup;
      disableWebPagePreview?: boolean;
    }
  ): Promise<TelegramMessage> {
    return this.call<TelegramMessage>("sendMessage", {
      chat_id: chatId,
      text,
      ...(options?.replyToMessageId ? { reply_to_message_id: options.replyToMessageId } : {}),
      ...(options?.replyMarkup ? { reply_markup: options.replyMarkup } : {}),
      ...(options?.disableWebPagePreview !== undefined
        ? { disable_web_page_preview: options.disableWebPagePreview }
        : { disable_web_page_preview: true }),
    });
  }

  async deleteMessage(chatId: number, messageId: number): Promise<void> {
    await this.call("deleteMessage", { chat_id: chatId, message_id: messageId }).catch(() => {});
  }

  async sendPhotoByUrl(
    chatId: number,
    photoUrl: string,
    caption?: string,
    replyMarkup?: ReplyMarkup
  ): Promise<TelegramMessage> {
    return this.call<TelegramMessage>("sendPhoto", {
      chat_id: chatId,
      photo: photoUrl,
      ...(caption ? { caption } : {}),
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
  }

  async sendPhotoBuffer(
    chatId: number,
    buffer: Buffer,
    filename: string,
    mimeType: string,
    caption?: string,
    replyMarkup?: ReplyMarkup
  ): Promise<TelegramMessage> {
    return this.uploadMultipart<TelegramMessage>(
      "sendPhoto",
      {
        chat_id: chatId,
        caption,
        reply_markup: replyMarkup ? JSON.stringify(replyMarkup) : undefined,
      },
      "photo",
      buffer,
      filename,
      mimeType
    );
  }

  async sendVideoByUrl(
    chatId: number,
    videoUrl: string,
    caption?: string,
    replyMarkup?: ReplyMarkup
  ): Promise<TelegramMessage> {
    return this.call<TelegramMessage>("sendVideo", {
      chat_id: chatId,
      video: videoUrl,
      supports_streaming: true,
      ...(caption ? { caption } : {}),
      ...(replyMarkup ? { reply_markup: replyMarkup } : {}),
    });
  }

  async sendVideoBuffer(
    chatId: number,
    buffer: Buffer,
    filename: string,
    mimeType: string,
    caption?: string,
    replyMarkup?: ReplyMarkup
  ): Promise<TelegramMessage> {
    return this.uploadMultipart<TelegramMessage>(
      "sendVideo",
      {
        chat_id: chatId,
        supports_streaming: true,
        caption,
        reply_markup: replyMarkup ? JSON.stringify(replyMarkup) : undefined,
      },
      "video",
      buffer,
      filename,
      mimeType
    );
  }

  async sendMediaGroup(chatId: number, media: MediaGroupItem[]): Promise<TelegramMessage[]> {
    return this.call<TelegramMessage[]>("sendMediaGroup", {
      chat_id: chatId,
      media,
    });
  }
}
