import crypto from "node:crypto";
import { db } from "../../db/client.js";
import { env } from "../../config/env.js";

export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

export function verifyAdminCredentials(email: string, password: string): { userId: string; role: string } | null {
  for (const user of db.adminUsers.values()) {
    if (user.email.toLowerCase() === email.toLowerCase()) {
      const incomingHash = hashPassword(password);
      if (crypto.timingSafeEqual(Buffer.from(incomingHash), Buffer.from(user.password_hash))) {
        return { userId: user.id, role: user.role };
      }
    }
  }
  return null;
}

export function createAdminSession(userId: string): string {
  const sessionToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = crypto.createHash("sha256").update(sessionToken).digest("hex");
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

  const sessionId = `ses_${crypto.randomBytes(8).toString("hex")}`;
  db.adminSessions.set(sessionId, {
    id: sessionId,
    admin_user_id: userId,
    token_hash: tokenHash,
    expires_at: expiresAt,
    created_at: new Date(),
  });

  return `${sessionId}:${sessionToken}`;
}

export function verifyAdminSession(rawSessionCookie?: string): boolean {
  if (!rawSessionCookie || !rawSessionCookie.includes(":")) return false;

  const [sessionId, token] = rawSessionCookie.split(":");
  const session = db.adminSessions.get(sessionId);
  if (!session) return false;

  if (new Date() > session.expires_at) {
    db.adminSessions.delete(sessionId);
    return false;
  }

  const expectedHash = crypto.createHash("sha256").update(token).digest("hex");
  return crypto.timingSafeEqual(Buffer.from(expectedHash), Buffer.from(session.token_hash));
}
