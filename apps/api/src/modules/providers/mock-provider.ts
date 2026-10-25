import { Readable } from "node:stream";
import crypto from "node:crypto";
import type { MediaItem, MediaProvider, ResolvedMedia, MediaSourceType } from "@instasave/contracts";

export class MockMediaProvider implements MediaProvider {
  public readonly name = "mock";

  async resolveMedia(url: URL): Promise<ResolvedMedia> {
    const pathname = url.pathname.toLowerCase();
    const shortcode = pathname.split("/").filter(Boolean)[1] || "sample";

    const isCarousel = pathname.includes("carousel") || shortcode.toLowerCase().includes("car");
    const isPhoto = pathname.startsWith("/p/") && !isCarousel;
    const isStory = pathname.startsWith("/stories/");
    
    let sourceType: MediaSourceType = "reel";
    if (isStory) sourceType = "story";
    else if (isCarousel) sourceType = "carousel";
    else if (isPhoto) sourceType = "post";

    const mediaId = `med_${crypto.randomBytes(8).toString("hex")}`;
    const accessToken = `tok_${crypto.randomBytes(16).toString("hex")}`;
    const expiresAt = new Date(Date.now() + 300 * 1000).toISOString();

    let items: MediaItem[] = [];

    if (sourceType === "carousel") {
      items = [
        {
          id: `item_${crypto.randomBytes(6).toString("hex")}_1`,
          type: "image",
          mimeType: "image/jpeg",
          filename: `instasave_${shortcode}_1.jpg`,
          sizeBytes: 1845200,
          downloadAvailable: true,
          thumbnailUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
          originalUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1600&auto=format&fit=crop&q=85",
          width: 1080,
          height: 1080,
        },
        {
          id: `item_${crypto.randomBytes(6).toString("hex")}_2`,
          type: "image",
          mimeType: "image/jpeg",
          filename: `instasave_${shortcode}_2.jpg`,
          sizeBytes: 2104500,
          downloadAvailable: true,
          thumbnailUrl: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=600&auto=format&fit=crop&q=80",
          originalUrl: "https://images.unsplash.com/photo-1579783902614-a3fb3927b675?w=1600&auto=format&fit=crop&q=85",
          width: 1080,
          height: 1350,
        },
        {
          id: `item_${crypto.randomBytes(6).toString("hex")}_3`,
          type: "video",
          mimeType: "video/mp4",
          filename: `instasave_${shortcode}_3.mp4`,
          sizeBytes: 15420000,
          downloadAvailable: true,
          thumbnailUrl: "https://images.unsplash.com/photo-1534447677768-be436bb09401?w=600&auto=format&fit=crop&q=80",
          originalUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
          width: 1080,
          height: 1920,
        },
      ];
    } else if (sourceType === "post") {
      items = [
        {
          id: `item_${crypto.randomBytes(6).toString("hex")}`,
          type: "image",
          mimeType: "image/jpeg",
          filename: `instasave_photo_${shortcode}.jpg`,
          sizeBytes: 2450000,
          downloadAvailable: true,
          thumbnailUrl: "https://images.unsplash.com/photo-1682687220063-4742bd7fd538?w=600&auto=format&fit=crop&q=80",
          originalUrl: "https://images.unsplash.com/photo-1682687220063-4742bd7fd538?w=1600&auto=format&fit=crop&q=85",
          width: 1080,
          height: 1080,
        },
      ];
    } else {
      // Reel / Video
      items = [
        {
          id: `item_${crypto.randomBytes(6).toString("hex")}`,
          type: "video",
          mimeType: "video/mp4",
          filename: `instasave_reel_${shortcode}.mp4`,
          sizeBytes: 12840000,
          downloadAvailable: true,
          thumbnailUrl: "https://images.unsplash.com/photo-1518770660439-4636190af475?w=600&auto=format&fit=crop&q=80",
          originalUrl: "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
          width: 1080,
          height: 1920,
        },
      ];
    }

    return {
      id: mediaId,
      provider: this.name,
      sourceType,
      items,
      accessToken,
      expiresAt,
      caption: "High quality Instagram media preview #instasave #reels",
      author: {
        username: "creative_creator",
        fullName: "Creative Creator",
        avatarUrl: "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80",
      },
    };
  }

  async getDownloadStream(
    item: MediaItem,
    signal: AbortSignal
  ): Promise<{
    stream: NodeJS.ReadableStream;
    mimeType: string;
    sizeBytes?: number;
  }> {
    // If explicitly instructed to fetch from remote network in mock mode
    if (process.env.FETCH_MOCK_NETWORK === "true" && item.originalUrl && item.originalUrl.startsWith("http")) {
      try {
        const response = await fetch(item.originalUrl, { signal });
        if (response.ok && response.body) {
          const reader = response.body.getReader();
          const nodeStream = new Readable({
            async read() {
              try {
                const { done, value } = await reader.read();
                if (done) {
                  this.push(null);
                } else {
                  this.push(Buffer.from(value));
                }
              } catch (err) {
                this.destroy(err as Error);
              }
            },
          });

          return {
            stream: nodeStream,
            mimeType: item.mimeType,
            sizeBytes: item.sizeBytes,
          };
        }
      } catch (e) {
        // Fallback to sample buffer stream
      }
    }

    // Fast deterministic in-memory stream for unit/integration tests and local development
    const sampleBuffer = Buffer.from(
      `Mock binary payload for ${item.filename} (${item.type})\nGenerated by InstaSave MockProvider.`
    );
    const stream = Readable.from(sampleBuffer);

    return {
      stream,
      mimeType: item.mimeType,
      sizeBytes: sampleBuffer.length,
    };
  }
}
