import { describe, it, expect, vi } from "vitest";
import type { ResolvedMedia } from "@instasave/contracts";
import { extractInstagramUrl, TelegramBotService } from "../modules/telegram/telegram.service.js";
import type { TelegramBotClient } from "../modules/telegram/telegram.client.js";

function createMockClient() {
  return {
    sendMessage: vi.fn().mockResolvedValue({ message_id: 99, chat: { id: 1, type: "private" } }),
    sendChatAction: vi.fn().mockResolvedValue(undefined),
    deleteMessage: vi.fn().mockResolvedValue(undefined),
    sendPhotoByUrl: vi.fn().mockResolvedValue({ message_id: 100, chat: { id: 1, type: "private" } }),
    sendPhotoBuffer: vi.fn().mockResolvedValue({ message_id: 101, chat: { id: 1, type: "private" } }),
    sendVideoByUrl: vi.fn().mockResolvedValue({ message_id: 102, chat: { id: 1, type: "private" } }),
    sendVideoBuffer: vi.fn().mockResolvedValue({ message_id: 103, chat: { id: 1, type: "private" } }),
    sendMediaGroup: vi.fn().mockResolvedValue([]),
  } as unknown as TelegramBotClient;
}

describe("Telegram Bot", () => {
  it("extracts Instagram URLs from messages", () => {
    expect(extractInstagramUrl("https://www.instagram.com/reel/ABC123/")).toBe(
      "https://www.instagram.com/reel/ABC123/"
    );
    expect(extractInstagramUrl("Mana video: https://www.instagram.com/share/H71Dg78gO!")).toBe(
      "https://www.instagram.com/share/H71Dg78gO"
    );
    expect(extractInstagramUrl("http://instagram.com/p/XYZ789/.")).toBe(
      "https://instagram.com/p/XYZ789/"
    );
    expect(extractInstagramUrl("salom qandaysan")).toBeNull();
    expect(extractInstagramUrl("https://youtube.com/watch?v=123")).toBeNull();
  });

  it("responds to /start command", async () => {
    const client = createMockClient();
    const bot = new TelegramBotService(client);

    await bot.handleUpdate({
      update_id: 1,
      message: { message_id: 10, chat: { id: 123, type: "private" }, text: "/start" },
    });

    expect(client.sendMessage).toHaveBeenCalledOnce();
    expect((client.sendMessage as any).mock.calls[0][1]).toContain("InstaSave botman");
  });

  it("sends single video reel and deletes status message", async () => {
    const client = createMockClient();
    const resolved: ResolvedMedia = {
      id: "med_1",
      provider: "mock",
      sourceType: "reel",
      accessToken: "tok_1",
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      caption: "Nice reel",
      items: [
        {
          id: "item_1",
          type: "video",
          mimeType: "video/mp4",
          filename: "reel.mp4",
          downloadAvailable: true,
          originalUrl: "https://cdn.example.com/reel.mp4",
        },
      ],
    };

    const recordDownload = vi.fn();
    const bot = new TelegramBotService(client, {
      resolveMedia: vi.fn().mockResolvedValue(resolved),
      recordDownload,
      downloadBuffer: vi.fn().mockResolvedValue(null),
    });

    await bot.handleUpdate({
      update_id: 2,
      message: {
        message_id: 11,
        chat: { id: 123, type: "private" },
        text: "https://www.instagram.com/reel/ABC123/",
      },
    });

    expect(client.sendVideoByUrl).toHaveBeenCalledWith(
      123,
      "https://cdn.example.com/reel.mp4",
      "Nice reel",
      undefined
    );
    expect(recordDownload).toHaveBeenCalledWith("med_1", "item_1", 0);
    expect(client.deleteMessage).toHaveBeenCalledWith(123, 99);
  });

  it("sends carousel using sendMediaGroup", async () => {
    const client = createMockClient();
    const resolved: ResolvedMedia = {
      id: "med_2",
      provider: "rapidapi",
      sourceType: "carousel",
      accessToken: "tok_2",
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      caption: "Two photos",
      items: [
        {
          id: "item_1",
          type: "image",
          mimeType: "image/jpeg",
          filename: "1.jpg",
          downloadAvailable: true,
          originalUrl: "https://cdn.example.com/1.jpg",
        },
        {
          id: "item_2",
          type: "image",
          mimeType: "image/jpeg",
          filename: "2.jpg",
          downloadAvailable: true,
          originalUrl: "https://cdn.example.com/2.jpg",
        },
      ],
    };

    const recordDownload = vi.fn();
    const bot = new TelegramBotService(client, {
      resolveMedia: vi.fn().mockResolvedValue(resolved),
      recordDownload,
      downloadBuffer: vi.fn().mockResolvedValue(null),
    });

    await bot.handleUpdate({
      update_id: 3,
      message: {
        message_id: 12,
        chat: { id: 123, type: "private" },
        text: "https://www.instagram.com/share/H71Dg78gO",
      },
    });

    expect(client.sendMediaGroup).toHaveBeenCalledOnce();
    expect((client.sendMediaGroup as any).mock.calls[0][1]).toHaveLength(2);
    expect(recordDownload).toHaveBeenCalledTimes(2);
  });

  it("falls back to buffer upload when Telegram URL send fails", async () => {
    const client = createMockClient();
    (client.sendPhotoByUrl as any).mockRejectedValueOnce(new Error("failed to get HTTP URL content"));

    const resolved: ResolvedMedia = {
      id: "med_3",
      provider: "rapidapi",
      sourceType: "post",
      accessToken: "tok_3",
      expiresAt: new Date(Date.now() + 60_000).toISOString(),
      items: [
        {
          id: "item_1",
          type: "image",
          mimeType: "image/jpeg",
          filename: "photo.jpg",
          downloadAvailable: true,
          originalUrl: "https://cdn.example.com/photo.jpg",
        },
      ],
    };

    const fakeBuf = Buffer.from("fakejpeg");
    const bot = new TelegramBotService(client, {
      resolveMedia: vi.fn().mockResolvedValue(resolved),
      recordDownload: vi.fn(),
      downloadBuffer: vi.fn().mockResolvedValue(fakeBuf),
    });

    await bot.handleUpdate({
      update_id: 4,
      message: {
        message_id: 13,
        chat: { id: 123, type: "private" },
        text: "https://www.instagram.com/p/XYZ789/",
      },
    });

    expect(client.sendPhotoBuffer).toHaveBeenCalledWith(
      123,
      fakeBuf,
      "photo.jpg",
      "image/jpeg",
      undefined,
      undefined
    );
  });

  it("handles /app command cleanly", async () => {
    const client = createMockClient();
    const bot = new TelegramBotService(client);

    await bot.handleUpdate({
      update_id: 5,
      message: { message_id: 14, chat: { id: 123, type: "private" }, text: "/app" },
    });

    expect(client.sendMessage).toHaveBeenCalledOnce();
  });
});
