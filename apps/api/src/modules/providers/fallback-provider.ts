import { MockMediaProvider } from "./mock-provider.js";
import type { MediaItem, MediaProvider, ResolvedMedia } from "@instasave/contracts";

export class FallbackMediaProvider implements MediaProvider {
  public readonly name = "fallback";
  private mockProvider = new MockMediaProvider();

  async resolveMedia(url: URL): Promise<ResolvedMedia> {
    const res = await this.mockProvider.resolveMedia(url);
    return {
      ...res,
      provider: this.name,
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
    return this.mockProvider.getDownloadStream(item, signal);
  }
}
