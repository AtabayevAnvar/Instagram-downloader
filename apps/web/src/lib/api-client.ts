import type {
  ResolvedMedia,
  ApiResponse,
  ContentReportPayload,
  AdminAnalyticsSummary,
} from "@instasave/contracts";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

/**
 * Resolves a backend-relative path like "/api/v1/downloads/..." against the API origin
 * so downloads work seamlessly both behind Nginx and in split-port local development.
 */
export function resolveApiUrl(path: string): string {
  if (!path) return API_BASE;
  if (/^https?:\/\//i.test(path)) return path;

  const origin = API_BASE.replace(/\/api\/v1\/?$/, "");
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${normalizedPath}`;
}

export class ApiError extends Error {
  constructor(public code: string, message: string) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const url = `${API_BASE}${endpoint}`;
  const headers = {
    "Content-Type": "application/json",
    ...(options.headers || {}),
  };

  try {
    const res = await fetch(url, {
      ...options,
      headers,
    });

    const json = (await res.json()) as ApiResponse<T>;

    if (!json.success) {
      throw new ApiError(json.error.code, json.error.message);
    }

    return json.data;
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    throw new ApiError("NETWORK_ERROR", err?.message || "Server bilan aloqa uzildi");
  }
}

export const apiClient = {
  // Resolve Instagram URL
  async resolveMedia(url: string): Promise<ResolvedMedia> {
    return request<ResolvedMedia>("/media/resolve", {
      method: "POST",
      body: JSON.stringify({ url }),
    });
  },

  // Create single item download token
  async createDownloadToken(mediaId: string, itemId: string, accessToken: string): Promise<{ downloadUrl: string; expiresAt: string }> {
    return request<{ downloadUrl: string; expiresAt: string }>("/downloads", {
      method: "POST",
      body: JSON.stringify({ mediaId, itemId, accessToken }),
    });
  },

  // Create ZIP archive job
  async createArchiveJob(mediaId: string, accessToken: string): Promise<{ jobId: string; archiveUrl: string }> {
    return request<{ jobId: string; archiveUrl: string }>("/downloads/archive", {
      method: "POST",
      body: JSON.stringify({ mediaId, accessToken }),
    });
  },

  // Submit copyright report
  async submitReport(data: ContentReportPayload): Promise<{ reportId: string; message: string }> {
    return request<{ reportId: string; message: string }>("/reports", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // Admin login
  async adminLogin(email: string, password: string) {
    return request<{ userId: string; role: string }>("/admin/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });
  },

  // Admin logout
  async adminLogout() {
    await fetch(`${API_BASE}/admin/auth/logout`, {
      method: "POST",
      credentials: "include",
    }).catch(() => {});
  },

  // Admin analytics
  async getAdminAnalytics(): Promise<AdminAnalyticsSummary> {
    return request<AdminAnalyticsSummary>("/admin/analytics", {
      credentials: "include",
    });
  },

  // Admin jobs
  async getAdminJobs() {
    return request<any[]>("/admin/jobs", {
      credentials: "include",
    });
  },

  // Admin providers
  async getAdminProviders() {
    return request<any[]>("/admin/providers", {
      credentials: "include",
    });
  },

  // Admin settings
  async getAdminSettings() {
    return request<any>("/admin/settings", {
      credentials: "include",
    });
  },

  async updateAdminSettings(settings: any) {
    return request<any>("/admin/settings", {
      method: "PUT",
      body: JSON.stringify(settings),
      credentials: "include",
    });
  },

  // Admin reports
  async getAdminReports() {
    return request<any[]>("/admin/reports", {
      credentials: "include",
    });
  },
};
