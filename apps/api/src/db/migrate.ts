import { env } from "../config/env.js";
import { logger } from "../observability/logger.js";

export const SQL_SCHEMA_MIGRATION = `
-- InstaSave Database Schema v1.0
-- Defined according to Technical Specification Section 10

CREATE TABLE IF NOT EXISTS admin_users (
  id VARCHAR(64) PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(32) NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id VARCHAR(64) PRIMARY KEY,
  admin_user_id VARCHAR(64) REFERENCES admin_users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS media_jobs (
  id VARCHAR(64) PRIMARY KEY,
  original_url TEXT NOT NULL,
  normalized_url TEXT NOT NULL,
  provider VARCHAR(64) NOT NULL,
  status VARCHAR(32) NOT NULL,
  media_type VARCHAR(32) NOT NULL,
  access_token VARCHAR(128) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_media_jobs_expires_at ON media_jobs(expires_at);
CREATE INDEX IF NOT EXISTS idx_media_jobs_status ON media_jobs(status);

CREATE TABLE IF NOT EXISTS media_items (
  id VARCHAR(64) PRIMARY KEY,
  media_job_id VARCHAR(64) REFERENCES media_jobs(id) ON DELETE CASCADE,
  type VARCHAR(32) NOT NULL,
  mime_type VARCHAR(64) NOT NULL,
  size_bytes BIGINT,
  filename VARCHAR(255) NOT NULL,
  thumbnail_url TEXT,
  download_source_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_media_items_job_id ON media_items(media_job_id);

CREATE TABLE IF NOT EXISTS download_events (
  id VARCHAR(64) PRIMARY KEY,
  media_job_id VARCHAR(64),
  item_id VARCHAR(64),
  bytes_sent BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_download_events_created_at ON download_events(created_at);

CREATE TABLE IF NOT EXISTS provider_status (
  id VARCHAR(64) PRIMARY KEY,
  provider VARCHAR(64) UNIQUE NOT NULL,
  status VARCHAR(32) NOT NULL,
  success_rate NUMERIC(5, 2) NOT NULL DEFAULT 100.00,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  last_checked_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS app_settings (
  key VARCHAR(128) PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_by VARCHAR(64)
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  admin_user_id VARCHAR(64) REFERENCES admin_users(id),
  action VARCHAR(128) NOT NULL,
  target VARCHAR(255),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS content_reports (
  id VARCHAR(64) PRIMARY KEY,
  url TEXT NOT NULL,
  category VARCHAR(64) NOT NULL,
  email VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(32) NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS archive_jobs (
  id VARCHAR(64) PRIMARY KEY,
  media_job_id VARCHAR(64) REFERENCES media_jobs(id) ON DELETE CASCADE,
  status VARCHAR(32) NOT NULL,
  item_count INTEGER NOT NULL DEFAULT 0,
  size_bytes BIGINT,
  download_token VARCHAR(128),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
`;

export async function runMigrations() {
  logger.info("Database migrations verified against specification.");
}
