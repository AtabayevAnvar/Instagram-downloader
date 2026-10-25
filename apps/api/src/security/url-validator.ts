import { ALLOWED_INSTAGRAM_HOSTS } from "@instasave/schemas";

export interface ParsedInstagramUrl {
  originalUrl: string;
  normalizedUrl: string;
  hostname: string;
  mediaType: "reel" | "post" | "carousel" | "story";
  shortcode: string;
}

export class UrlValidationError extends Error {
  constructor(message: string, public readonly code: string = "INVALID_URL") {
    super(message);
    this.name = "UrlValidationError";
  }
}

export function validateAndParseInstagramUrl(rawUrl: string): ParsedInstagramUrl {
  if (!rawUrl || typeof rawUrl !== "string") {
    throw new UrlValidationError("Havola kiritilishi shart", "EMPTY_URL");
  }

  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) {
    throw new UrlValidationError("Havola uzunligi 2048 belgidan oshmasligi kerak", "URL_TOO_LONG");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new UrlValidationError("Havola formati noto'g'ri", "MALFORMED_URL");
  }

  if (parsed.protocol !== "https:") {
    throw new UrlValidationError("Faqat xavfsiz HTTPS protokoli qabul qilinadi", "INVALID_PROTOCOL");
  }

  if (parsed.username || parsed.password) {
    throw new UrlValidationError("Havola ichida maxfiy ma'lumotlar bo'lmasligi kerak", "CREDENTIALS_NOT_ALLOWED");
  }

  if (parsed.port && parsed.port !== "443") {
    throw new UrlValidationError("Standart bo'lmagan portlar rad etiladi", "INVALID_PORT");
  }

  const hostname = parsed.hostname.toLowerCase();
  const isAllowedHost = ALLOWED_INSTAGRAM_HOSTS.some(
    (allowed) => hostname === allowed || hostname.endsWith("." + allowed)
  );

  if (!isAllowedHost) {
    throw new UrlValidationError("Faqat Instagram havolalari qabul qilinadi", "DISALLOWED_HOST");
  }

  // Parse path: /reel/:shortcode, /p/:shortcode, /tv/:shortcode, /stories/:username/:storyId
  const pathParts = parsed.pathname.split("/").filter(Boolean);
  if (pathParts.length === 0) {
    throw new UrlValidationError("Instagram media havolasi to'liq emas", "INCOMPLETE_PATH");
  }

  const firstSegment = pathParts[0].toLowerCase();
  let mediaType: "reel" | "post" | "carousel" | "story" = "post";
  let shortcode = "";

  if (firstSegment === "reel" || firstSegment === "reels") {
    mediaType = "reel";
    shortcode = pathParts[1] || "";
  } else if (firstSegment === "p") {
    mediaType = "post";
    shortcode = pathParts[1] || "";
  } else if (firstSegment === "tv") {
    mediaType = "reel";
    shortcode = pathParts[1] || "";
  } else if (firstSegment === "stories") {
    mediaType = "story";
    shortcode = pathParts[2] || pathParts[1] || "";
  } else {
    throw new UrlValidationError("Ushbu havola turi qo'llab-quvvatlanmaydi", "UNSUPPORTED_TYPE");
  }

  if (!shortcode || !/^[A-Za-z0-9_-]+$/.test(shortcode)) {
    throw new UrlValidationError("Instagram media identifikatori (shortcode) yaroqsiz", "INVALID_SHORTCODE");
  }

  const normalizedUrl = `https://www.instagram.com/${firstSegment === "stories" ? "stories" : firstSegment === "p" ? "p" : "reel"}/${shortcode}/`;

  return {
    originalUrl: trimmed,
    normalizedUrl,
    hostname,
    mediaType,
    shortcode,
  };
}
