import { describe, it, expect } from "vitest";
import { validateAndParseInstagramUrl, UrlValidationError } from "../security/url-validator.js";

describe("URL Validator & Allowlist Security", () => {
  it("should accept valid Reels URL", () => {
    const res = validateAndParseInstagramUrl("https://www.instagram.com/reel/C123456789_/");
    expect(res.mediaType).toBe("reel");
    expect(res.shortcode).toBe("C123456789_");
    expect(res.hostname).toBe("www.instagram.com");
  });

  it("should accept valid Post URL", () => {
    const res = validateAndParseInstagramUrl("https://instagram.com/p/DB12345678/");
    expect(res.mediaType).toBe("post");
    expect(res.shortcode).toBe("DB12345678");
  });

  it("should accept valid Instagram /share/ URLs", () => {
    const direct = validateAndParseInstagramUrl("https://www.instagram.com/share/H71Dg78gO");
    expect(direct.shortcode).toBe("H71Dg78gO");
    expect(direct.normalizedUrl).toBe("https://www.instagram.com/share/H71Dg78gO/");

    const shareReel = validateAndParseInstagramUrl("https://www.instagram.com/share/reel/ABC123xyz/");
    expect(shareReel.mediaType).toBe("reel");
    expect(shareReel.shortcode).toBe("ABC123xyz");
    expect(shareReel.normalizedUrl).toBe("https://www.instagram.com/share/reel/ABC123xyz/");
  });

  it("should reject non-HTTPS URLs", () => {
    expect(() => validateAndParseInstagramUrl("http://www.instagram.com/reel/123/")).toThrow(
      UrlValidationError
    );
  });

  it("should reject fake or phishing domains", () => {
    expect(() => validateAndParseInstagramUrl("https://instagram.com.attacker.com/reel/123/")).toThrow(
      UrlValidationError
    );
    expect(() => validateAndParseInstagramUrl("https://evil-instagram.com/p/123/")).toThrow(
      UrlValidationError
    );
  });

  it("should reject URLs with embedded credentials", () => {
    expect(() =>
      validateAndParseInstagramUrl("https://user:password@www.instagram.com/p/123/")
    ).toThrow(UrlValidationError);
  });

  it("should reject non-standard ports", () => {
    expect(() => validateAndParseInstagramUrl("https://www.instagram.com:8443/reel/123/")).toThrow(
      UrlValidationError
    );
  });

  it("should reject oversized URLs", () => {
    const longUrl = "https://www.instagram.com/reel/" + "a".repeat(2100) + "/";
    expect(() => validateAndParseInstagramUrl(longUrl)).toThrow(UrlValidationError);
  });
});
