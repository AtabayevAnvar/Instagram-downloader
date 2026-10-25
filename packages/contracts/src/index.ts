export type MediaType = "video" | "image";

export type MediaSourceType = "reel" | "post" | "carousel" | "story";

export interface MediaItem {
  id: string;
  type: MediaType;
  mimeType: string;
  filename: string;
  sizeBytes?: number;
  downloadAvailable: boolean;
  thumbnailUrl?: string;
  originalUrl?: string;
  width?: number;
  height?: number;
}

export interface ResolvedMedia {
  id: string;
  provider: string;
  sourceType: MediaSourceType;
  items: MediaItem[];
  accessToken: string;
  expiresAt: string;
  caption?: string;
  author?: {
    username?: string;
    fullName?: string;
    avatarUrl?: string;
  };
}

export interface MediaProvider {
  readonly name: string;
  resolveMedia(url: URL): Promise<ResolvedMedia>;
  getDownloadStream(
    item: MediaItem,
    signal: AbortSignal
  ): Promise<{
    stream: NodeJS.ReadableStream;
    mimeType: string;
    sizeBytes?: number;
  }>;
}

export type SupportedLocale = "en" | "ru" | "uz";

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  requestId: string;
}

export interface ApiErrorDetail {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetail;
  requestId: string;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface DownloadTokenPayload {
  mediaId: string;
  itemId: string;
  expiresAt: number;
}

export interface ArchiveJobStatus {
  id: string;
  mediaId: string;
  status: "pending" | "processing" | "completed" | "failed";
  itemCount: number;
  downloadUrl?: string;
  sizeBytes?: number;
  expiresAt: string;
  error?: string;
}

export interface ContentReportPayload {
  url: string;
  category: "copyright" | "privacy" | "inappropriate" | "other";
  email: string;
  description: string;
}

export interface AdminAnalyticsSummary {
  totalResolves: number;
  totalDownloads: number;
  totalBytesSent: number;
  activeProviders: number;
  errorRatePercent: number;
  period: "24h" | "7d" | "30d";
}

export interface AppSettings {
  rateLimitMaxRequests: number;
  rateLimitWindowSeconds: number;
  mediaResultTtlSeconds: number;
  downloadTokenTtlSeconds: number;
  adsEnabled: boolean;
  storiesEnabled: boolean;
  activeProvider: string;
  blockedUrls: string[];
}
