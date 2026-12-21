import { ALLOWED_INSTAGRAM_HOSTS } from "@instasave/schemas";
import { verifyHostSafe } from "./ssrf-protection.js";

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
  } else if (firstSegment === "share") {
    const subSegment = (pathParts[1] || "").toLowerCase();
    if (subSegment === "reel" || subSegment === "reels" || subSegment === "tv") {
      mediaType = "reel";
      shortcode = pathParts[2] || "";
    } else if (subSegment === "p") {
      mediaType = "post";
      shortcode = pathParts[2] || "";
    } else if (subSegment === "stories") {
      mediaType = "story";
      shortcode = pathParts[3] || pathParts[2] || "";
    } else {
      mediaType = "post";
      shortcode = pathParts[1] || "";
    }
  } else {
    throw new UrlValidationError("Ushbu havola turi qo'llab-quvvatlanmaydi", "UNSUPPORTED_TYPE");
  }

  if (!shortcode || !/^[A-Za-z0-9_-]+$/.test(shortcode)) {
    throw new UrlValidationError("Instagram media identifikatori (shortcode) yaroqsiz", "INVALID_SHORTCODE");
  }

  let normalizedUrl: string;
  if (firstSegment === "share") {
    const subSegment = (pathParts[1] || "").toLowerCase();
    if (["reel", "reels", "p", "tv", "stories"].includes(subSegment) && pathParts[2]) {
      normalizedUrl = `https://www.instagram.com/share/${subSegment === "reels" ? "reel" : subSegment}/${shortcode}/`;
    } else {
      normalizedUrl = `https://www.instagram.com/share/${shortcode}/`;
    }
  } else {
    normalizedUrl = `https://www.instagram.com/${firstSegment === "stories" ? "stories" : firstSegment === "p" ? "p" : "reel"}/${shortcode}/`;
  }

  return {
    originalUrl: trimmed,
    normalizedUrl,
    hostname,
    mediaType,
    shortcode,
  };
}

/**
 * Safely resolves Instagram /share/ redirect links to their canonical /p/, /reel/, /tv/, or /stories/ URL.
 * Only follows HTTPS redirects that stay on allowed Instagram hosts and pass SSRF IP checks.
 */
export async function resolveShareRedirectUrl(parsed: ParsedInstagramUrl): Promise<ParsedInstagramUrl> {
  if (!parsed.normalizedUrl.includes("/share/")) {
    return parsed;
  }

  let currentUrl = parsed.normalizedUrl;
  const maxHops = 3;

  for (let hop = 0; hop < maxHops; hop++) {
    const currentParsed = new URL(currentUrl);
    if (currentParsed.protocol !== "https:") {
      throw new UrlValidationError("Faqat xavfsiz HTTPS protokoli qabul qilinadi", "INVALID_PROTOCOL");
    }
    const host = currentParsed.hostname.toLowerCase();
    const isAllowed = ALLOWED_INSTAGRAM_HOSTS.some(
      (allowed) => host === allowed || host.endsWith("." + allowed)
    );
    if (!isAllowed) {
      throw new UrlValidationError("Share havolasi ruxsat etilmagan domenga yo'naltirildi", "DISALLOWED_HOST");
    }

    await verifyHostSafe(host);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 8000);
    let response: Response;
    try {
      response = await fetch(currentUrl, {
        method: "HEAD",
        redirect: "manual",
        signal: controller.signal,
      });
      if (response.status === 405) {
        response = await fetch(currentUrl, {
          method: "GET",
          redirect: "manual",
          signal: controller.signal,
        });
        await response.body?.cancel().catch(() => {});
      }
    } catch {
      throw new UrlValidationError("Instagram share havolasini ochib bo'lmadi", "UNSUPPORTED_TYPE");
    } finally {
      clearTimeout(timeoutId);
    }

    if (response.status === 404) {
      throw new UrlValidationError("Media mavjud emas, o'chirilgan yoki profil yopiq (private)", "NOT_FOUND");
    }

    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      const nextUrl = new URL(location, currentUrl).toString();
      const nextParsedObj = new URL(nextUrl);
      if (nextParsedObj.pathname.toLowerCase().startsWith("/share/")) {
        currentUrl = nextUrl;
        continue;
      }
      const canonical = validateAndParseInstagramUrl(nextUrl);
      return {
        ...canonical,
        originalUrl: parsed.originalUrl,
      };
    }

    break;
  }

  throw new UrlValidationError("Instagram share havolasidan media manzili topilmadi", "UNSUPPORTED_TYPE");
}
