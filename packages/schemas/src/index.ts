import { z } from "zod";

// Allowed Instagram Hostnames according to spec section 3.1 & 11.1
export const ALLOWED_INSTAGRAM_HOSTS = [
  "instagram.com",
  "www.instagram.com",
  "m.instagram.com",
  "instagr.am"
] as const;

// URL validation schema according to section 3.1 & 11.1
export const InstagramUrlSchema = z
  .string()
  .trim()
  .min(1, "URL kiritilishi shart")
  .max(2048, "URL uzunligi 2048 belgidan oshmasligi kerak")
  .refine((val) => {
    try {
      const parsed = new URL(val);
      if (parsed.protocol !== "https:") return false;
      const host = parsed.hostname.toLowerCase();
      return ALLOWED_INSTAGRAM_HOSTS.some(
        (allowed) => host === allowed || host.endsWith("." + allowed)
      );
    } catch {
      return false;
    }
  }, {
    message: "Faqat haqiqiy HTTPS Instagram havolalari qabul qilinadi"
  })
  .refine((val) => {
    try {
      const parsed = new URL(val);
      // Ensure path matches typical IG post/reel/tv/p/stories/share patterns
      return /^\/(p|reel|reels|tv|stories|share)\/([^/?#]+)/i.test(parsed.pathname);
    } catch {
      return false;
    }
  }, {
    message: "Instagram Reels, Post yoki Karusel havolasi bo'lishi kerak"
  });

export const ResolveMediaRequestSchema = z.object({
  url: InstagramUrlSchema,
});

export type ResolveMediaRequest = z.infer<typeof ResolveMediaRequestSchema>;

export const CreateDownloadTokenRequestSchema = z.object({
  mediaId: z.string().min(1),
  itemId: z.string().min(1),
  accessToken: z.string().min(1),
});

export type CreateDownloadTokenRequest = z.infer<typeof CreateDownloadTokenRequestSchema>;

export const CreateArchiveJobRequestSchema = z.object({
  mediaId: z.string().min(1),
  accessToken: z.string().min(1),
});

export type CreateArchiveJobRequest = z.infer<typeof CreateArchiveJobRequestSchema>;

export const ContentReportRequestSchema = z.object({
  url: InstagramUrlSchema,
  category: z.enum(["copyright", "privacy", "inappropriate", "other"]),
  email: z.string().email("Haqiqiy email manzilini kiriting"),
  description: z.string().min(10, "Tavsif kamida 10 ta belgidan iborat bo'lishi kerak").max(2000),
});

export type ContentReportRequest = z.infer<typeof ContentReportRequestSchema>;

export const AdminLoginRequestSchema = z.object({
  email: z.string().email("Email noto'g'ri"),
  password: z.string().min(8, "Parol kamida 8 ta belgi bo'lishi kerak"),
});

export type AdminLoginRequest = z.infer<typeof AdminLoginRequestSchema>;

export const UpdateSettingsRequestSchema = z.object({
  rateLimitMaxRequests: z.number().int().min(1).max(100).optional(),
  rateLimitWindowSeconds: z.number().int().min(10).max(3600).optional(),
  mediaResultTtlSeconds: z.number().int().min(60).max(86400).optional(),
  downloadTokenTtlSeconds: z.number().int().min(60).max(3600).optional(),
  adsEnabled: z.boolean().optional(),
  storiesEnabled: z.boolean().optional(),
  activeProvider: z.string().optional(),
  blockedUrls: z.array(z.string()).optional(),
});

export type UpdateSettingsRequest = z.infer<typeof UpdateSettingsRequestSchema>;
