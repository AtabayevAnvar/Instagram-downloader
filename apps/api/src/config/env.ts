import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const EnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default("0.0.0.0"),
  WEB_BASE_URL: z.string().default("http://localhost:3000"),
  API_BASE_URL: z.string().default("http://localhost:4000"),
  
  DATABASE_URL: z.string().optional(),
  REDIS_URL: z.string().optional(),

  ADMIN_EMAIL: z.string().default("admin@instasave.app"),
  ADMIN_PASSWORD: z.string().default("AdminPassword123!"),
  ADMIN_SESSION_SECRET: z.string().default("instasave_dev_session_secret_32chars_long_key!"),
  DOWNLOAD_TOKEN_SECRET: z.string().default("instasave_dev_download_token_secret_hmac_key!"),

  MEDIA_PROVIDER: z.enum(["mock", "rapidapi", "cobalt"]).default("mock"),
  MEDIA_PROVIDER_API_KEY: z.string().default(""),
  MEDIA_PROVIDER_API_HOST: z.string().default(""),
  MEDIA_PROVIDER_API_PATH: z.string().default(""),

  MEDIA_RESULT_TTL_SECONDS: z.coerce.number().default(300),
  DOWNLOAD_TOKEN_TTL_SECONDS: z.coerce.number().default(300),
  RATE_LIMIT_WINDOW_SECONDS: z.coerce.number().default(60),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().default(10),
  RESOLVE_TIMEOUT_MS: z.coerce.number().default(15000),

  MAX_MEDIA_SIZE_BYTES: z.coerce.number().default(104857600), // 100 MB
  MAX_ARCHIVE_SIZE_BYTES: z.coerce.number().default(262144000), // 250 MB

  LOG_LEVEL: z.string().default("info"),
  FEATURE_ADS_ENABLED: z.coerce.boolean().default(false),
  FEATURE_STORIES_ENABLED: z.coerce.boolean().default(false),

  TELEGRAM_BOT_TOKEN: z.string().default(""),
  TELEGRAM_BOT_MODE: z.enum(["polling", "webhook", "off"]).default("polling"),
  TELEGRAM_WEBHOOK_SECRET: z.string().default(""),
});

export const env = EnvSchema.parse(process.env);
export type Env = z.infer<typeof EnvSchema>;
