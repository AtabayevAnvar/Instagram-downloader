import type { MediaProvider } from "@instasave/contracts";
import { MockMediaProvider } from "./mock-provider.js";
import { RapidApiMediaProvider } from "./rapidapi-provider.js";
import { FallbackMediaProvider } from "./fallback-provider.js";
import { env } from "../../config/env.js";
import { logger } from "../../observability/logger.js";
import { db } from "../../db/client.js";

export class ProviderRegistry {
  private providers: Map<string, MediaProvider> = new Map();

  constructor() {
    this.register(new MockMediaProvider());
    this.register(new FallbackMediaProvider());
    if (env.MEDIA_PROVIDER_API_KEY) {
      this.register(new RapidApiMediaProvider());
    }
  }

  public register(provider: MediaProvider): void {
    this.providers.set(provider.name, provider);
  }

  public getProvider(name?: string): MediaProvider {
    let targetName = name;
    if (!targetName) {
      const settingVal = db.appSettings.get("activeProvider")?.value;
      if (settingVal) {
        try {
          const parsed = JSON.parse(settingVal);
          targetName = typeof parsed === "string" ? parsed : settingVal;
        } catch {
          targetName = settingVal;
        }
      }
    }
    targetName = targetName || env.MEDIA_PROVIDER;

    const provider = this.providers.get(targetName);
    if (!provider) {
      logger.warn({ requested: targetName }, "Provider not found, defaulting to mock");
      return this.providers.get("mock")!;
    }
    return provider;
  }

  public listProviders(): { name: string; available: boolean }[] {
    return Array.from(this.providers.keys()).map((name) => ({
      name,
      available: true,
    }));
  }
}

export const providerRegistry = new ProviderRegistry();
