import { describe, it, expect } from "vitest";
import { TokenService, TokenSecurityError } from "../security/token-service.js";

describe("HMAC Short-lived Token Service", () => {
  const service = new TokenService("test_secret_for_unit_tests_32chars_long!");

  it("should generate and verify valid token within TTL", () => {
    const token = service.generateDownloadToken("med_12345", "item_67890", 300);
    expect(typeof token).toBe("string");
    expect(token.length).toBeGreaterThan(40);

    const payload = service.verifyDownloadToken(token);
    expect(payload.mediaId).toBe("med_12345");
    expect(payload.itemId).toBe("item_67890");
    expect(payload.expiresAt).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  it("should reject tampered token signatures", () => {
    const token = service.generateDownloadToken("med_12345", "item_67890", 300);
    // Tamper one character in token
    const tamperedToken = token.substring(0, 10) + (token[10] === "a" ? "b" : "a") + token.substring(11);

    expect(() => service.verifyDownloadToken(tamperedToken)).toThrow(TokenSecurityError);
  });

  it("should reject expired tokens", () => {
    // Generate token with negative TTL (already expired)
    const expiredToken = service.generateDownloadToken("med_12345", "item_67890", -10);
    expect(() => service.verifyDownloadToken(expiredToken)).toThrow("muddati tugagan");
  });
});
