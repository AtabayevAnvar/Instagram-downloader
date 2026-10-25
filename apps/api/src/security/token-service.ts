import crypto from "node:crypto";
import { env } from "../config/env.js";

export interface TokenPayload {
  mediaId: string;
  itemId: string;
  expiresAt: number;
}

export class TokenSecurityError extends Error {
  constructor(message: string, public readonly code: string = "INVALID_TOKEN") {
    super(message);
    this.name = "TokenSecurityError";
  }
}

export class TokenService {
  private secret: string;

  constructor(secret: string = env.DOWNLOAD_TOKEN_SECRET) {
    this.secret = secret;
  }

  /**
   * Generates a cryptographic HMAC-SHA256 signed download token
   */
  generateDownloadToken(mediaId: string, itemId: string, ttlSeconds: number = env.DOWNLOAD_TOKEN_TTL_SECONDS): string {
    const expiresAt = Math.floor(Date.now() / 1000) + ttlSeconds;
    const payload: TokenPayload = { mediaId, itemId, expiresAt };
    const payloadBuf = Buffer.from(JSON.stringify(payload), "utf8");

    const signature = crypto
      .createHmac("sha256", this.secret)
      .update(payloadBuf)
      .digest(); // 32 bytes binary

    return Buffer.concat([signature, payloadBuf]).toString("base64url");
  }

  /**
   * Verifies and decodes a download token
   */
  verifyDownloadToken(token: string): TokenPayload {
    if (!token || typeof token !== "string") {
      throw new TokenSecurityError("Token formati yaroqsiz", "MALFORMED_TOKEN");
    }

    let raw: Buffer;
    try {
      raw = Buffer.from(token, "base64url");
    } catch {
      throw new TokenSecurityError("Token dekodlanmadi", "MALFORMED_TOKEN");
    }

    if (raw.length <= 32) {
      throw new TokenSecurityError("Token uzunligi yetarli emas", "MALFORMED_TOKEN");
    }

    const providedSignature = raw.subarray(0, 32);
    const payloadBuf = raw.subarray(32);

    const expectedSignature = crypto
      .createHmac("sha256", this.secret)
      .update(payloadBuf)
      .digest();

    if (!crypto.timingSafeEqual(expectedSignature, providedSignature)) {
      throw new TokenSecurityError("Token imzosi tasdiqlanmadi", "INVALID_SIGNATURE");
    }

    let payload: TokenPayload;
    try {
      payload = JSON.parse(payloadBuf.toString("utf8"));
    } catch {
      throw new TokenSecurityError("Token ma'lumotlarini o'qib bo'lmadi", "INVALID_PAYLOAD");
    }

    const currentTimestamp = Math.floor(Date.now() / 1000);
    if (payload.expiresAt < currentTimestamp) {
      throw new TokenSecurityError("Yuklab olish tokenining amal qilish muddati tugagan", "TOKEN_EXPIRED");
    }

    return payload;
  }
}

export const tokenService = new TokenService();
