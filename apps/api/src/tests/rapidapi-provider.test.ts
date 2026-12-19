import { describe, it, expect } from "vitest";
import { RapidApiMediaProvider, ProviderError } from "../modules/providers/rapidapi-provider.js";

describe("RapidApiMediaProvider Normalization", () => {
  const provider = new RapidApiMediaProvider(
    "test_key",
    "instagram-downloader-download-instagram-videos-stories1.p.rapidapi.com",
    "/fetch"
  );

  it("should normalize FastSaver single video response", () => {
    const raw = {
      ok: true,
      download_url: "https://cdn.example.com/reel_video.mp4",
      filename: "sample_reel.mp4",
      caption: "Test reel caption",
      thumbnails: {
        low: "https://cdn.example.com/thumb_low.jpg",
        max: "https://cdn.example.com/thumb_max.jpg",
      },
      author: {
        username: "test_user",
        fullName: "Test User",
      },
    };

    const result = provider.normalizeResponse(raw, new URL("https://www.instagram.com/reel/C89abcdef12/"));
    expect(result.provider).toBe("rapidapi");
    expect(result.sourceType).toBe("reel");
    expect(result.items).toHaveLength(1);
    expect(result.items[0].type).toBe("video");
    expect(result.items[0].mimeType).toBe("video/mp4");
    expect(result.items[0].thumbnailUrl).toBe("https://cdn.example.com/thumb_max.jpg");
    expect(result.items[0].originalUrl).toBe("https://cdn.example.com/reel_video.mp4");
    expect(result.author?.username).toBe("test_user");
  });

  it("should normalize carousel medias array response", () => {
    const raw = {
      ok: true,
      title: "Carousel post",
      medias: [
        { type: "image", url: "https://cdn.example.com/slide1.jpg", thumbnail: "https://cdn.example.com/t1.jpg" },
        { type: "video", url: "https://cdn.example.com/slide2.mp4", thumbnail: "https://cdn.example.com/t2.jpg" },
      ],
    };

    const result = provider.normalizeResponse(raw, new URL("https://www.instagram.com/p/DetcJOUH4_r/"));
    expect(result.sourceType).toBe("carousel");
    expect(result.items).toHaveLength(2);
    expect(result.items[0].type).toBe("image");
    expect(result.items[1].type).toBe("video");
  });

  it("should throw ProviderError 404 when no downloadable media is present", () => {
    expect(() =>
      provider.normalizeResponse({ ok: true, medias: [] }, new URL("https://www.instagram.com/p/DetcJOUH4_r/"))
    ).toThrow(ProviderError);
  });
});
