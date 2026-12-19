import crypto from "node:crypto";
import { env } from "../config/env.js";
import type {
  AdminUserRecord,
  AdminSessionRecord,
  MediaJobRecord,
  MediaItemRecord,
  DownloadEventRecord,
  ProviderStatusRecord,
  AppSettingRecord,
  AuditLogRecord,
  ContentReportRecord,
  ArchiveJobRecord,
} from "./schema.js";

/**
 * High-performance In-Memory Repository & Database Abstraction
 */
class InMemoryDatabase {
  public adminUsers: Map<string, AdminUserRecord> = new Map();
  public adminSessions: Map<string, AdminSessionRecord> = new Map();
  public mediaJobs: Map<string, MediaJobRecord> = new Map();
  public mediaItems: Map<string, MediaItemRecord[]> = new Map(); // keyed by media_job_id
  public downloadEvents: DownloadEventRecord[] = [];
  public providerStatus: Map<string, ProviderStatusRecord> = new Map();
  public appSettings: Map<string, AppSettingRecord> = new Map();
  public auditLogs: AuditLogRecord[] = [];
  public contentReports: Map<string, ContentReportRecord> = new Map();
  public archiveJobs: Map<string, ArchiveJobRecord> = new Map();

  constructor() {
    this.seedDefaultData();
  }

  private seedDefaultData() {
    // Seed default admin (email: admin@instasave.app, password: AdminPassword123!)
    // Argon2id or sha256 hash for seed
    const defaultAdminId = "usr_admin_default";
    const passwordHash = crypto.createHash("sha256").update("AdminPassword123!").digest("hex");

    this.adminUsers.set(defaultAdminId, {
      id: defaultAdminId,
      email: "admin@instasave.app",
      password_hash: passwordHash,
      role: "superadmin",
      created_at: new Date(),
    });

    // Seed default providers
    this.providerStatus.set("mock", {
      id: "prov_mock",
      provider: "mock",
      status: "active",
      success_rate: 100,
      latency_ms: 120,
      last_checked_at: new Date(),
    });

    this.providerStatus.set("rapidapi", {
      id: "prov_rapidapi",
      provider: "rapidapi",
      status: "active",
      success_rate: 98.5,
      latency_ms: 1850,
      last_checked_at: new Date(),
    });

    // Seed default settings from environment
    const defaultSettings: Record<string, string> = {
      rateLimitMaxRequests: String(env.RATE_LIMIT_MAX_REQUESTS),
      rateLimitWindowSeconds: String(env.RATE_LIMIT_WINDOW_SECONDS),
      mediaResultTtlSeconds: String(env.MEDIA_RESULT_TTL_SECONDS),
      downloadTokenTtlSeconds: String(env.DOWNLOAD_TOKEN_TTL_SECONDS),
      adsEnabled: String(env.FEATURE_ADS_ENABLED),
      storiesEnabled: String(env.FEATURE_STORIES_ENABLED),
      activeProvider: env.NODE_ENV === "test" || Boolean(process.env.VITEST) ? "mock" : env.MEDIA_PROVIDER,
      blockedUrls: "[]",
    };

    for (const [key, value] of Object.entries(defaultSettings)) {
      this.appSettings.set(key, {
        key,
        value,
        updated_at: new Date(),
        updated_by: "system",
      });
    }
  }

  // Media jobs
  public saveMediaJob(job: MediaJobRecord, items: MediaItemRecord[]): void {
    this.mediaJobs.set(job.id, job);
    this.mediaItems.set(job.id, items);
  }

  public getMediaJob(id: string): MediaJobRecord | undefined {
    const job = this.mediaJobs.get(id);
    if (!job) return undefined;
    if (new Date() > job.expires_at) {
      this.mediaJobs.delete(id);
      this.mediaItems.delete(id);
      return undefined;
    }
    return job;
  }

  public getMediaItems(jobId: string): MediaItemRecord[] {
    return this.mediaItems.get(jobId) || [];
  }

  public findMediaItem(jobId: string, itemId: string): MediaItemRecord | undefined {
    const items = this.getMediaItems(jobId);
    return items.find((i) => i.id === itemId);
  }

  // Download events
  public recordDownloadEvent(mediaJobId: string, itemId: string, bytesSent: number): void {
    this.downloadEvents.push({
      id: `evt_${crypto.randomUUID()}`,
      media_job_id: mediaJobId,
      item_id: itemId,
      bytes_sent: bytesSent,
      created_at: new Date(),
    });
  }

  // Cleanup expired items
  public cleanupExpired(): { cleanedJobs: number; cleanedArchives: number; cleanedSessions: number } {
    const now = new Date();
    let cleanedJobs = 0;
    let cleanedArchives = 0;
    let cleanedSessions = 0;

    for (const [id, job] of this.mediaJobs.entries()) {
      if (now > job.expires_at) {
        this.mediaJobs.delete(id);
        this.mediaItems.delete(id);
        cleanedJobs++;
      }
    }

    for (const [id, arc] of this.archiveJobs.entries()) {
      if (now > arc.expires_at) {
        this.archiveJobs.delete(id);
        cleanedArchives++;
      }
    }

    for (const [id, ses] of this.adminSessions.entries()) {
      if (now > ses.expires_at) {
        this.adminSessions.delete(id);
        cleanedSessions++;
      }
    }

    return { cleanedJobs, cleanedArchives, cleanedSessions };
  }
}

export const db = new InMemoryDatabase();
