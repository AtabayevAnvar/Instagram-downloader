export interface AdminUserRecord {
  id: string;
  email: string;
  password_hash: string;
  role: "admin" | "superadmin";
  created_at: Date;
}

export interface AdminSessionRecord {
  id: string;
  admin_user_id: string;
  token_hash: string;
  expires_at: Date;
  created_at: Date;
}

export interface MediaJobRecord {
  id: string;
  original_url: string;
  normalized_url: string;
  provider: string;
  status: "pending" | "resolved" | "failed";
  media_type: "reel" | "post" | "carousel" | "story";
  access_token: string;
  created_at: Date;
  expires_at: Date;
}

export interface MediaItemRecord {
  id: string;
  media_job_id: string;
  type: "video" | "image";
  mime_type: string;
  size_bytes?: number;
  filename: string;
  thumbnail_url?: string;
  download_source_url?: string;
  created_at: Date;
}

export interface DownloadEventRecord {
  id: string;
  media_job_id: string;
  item_id: string;
  bytes_sent: number;
  created_at: Date;
}

export interface ProviderStatusRecord {
  id: string;
  provider: string;
  status: "active" | "degraded" | "inactive";
  success_rate: number;
  latency_ms: number;
  last_checked_at: Date;
}

export interface AppSettingRecord {
  key: string;
  value: string;
  updated_at: Date;
  updated_by?: string;
}

export interface AuditLogRecord {
  id: string;
  admin_user_id: string;
  action: string;
  target?: string;
  created_at: Date;
}

export interface ContentReportRecord {
  id: string;
  url: string;
  category: "copyright" | "privacy" | "inappropriate" | "other";
  email: string;
  description: string;
  status: "pending" | "reviewed" | "resolved" | "dismissed";
  created_at: Date;
}

export interface ArchiveJobRecord {
  id: string;
  media_job_id: string;
  status: "pending" | "processing" | "completed" | "failed";
  item_count: number;
  size_bytes?: number;
  download_token?: string;
  expires_at: Date;
  created_at: Date;
}
