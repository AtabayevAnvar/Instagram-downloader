import type { FastifyPluginAsync } from "fastify";
import crypto from "node:crypto";
import { AdminLoginRequestSchema, UpdateSettingsRequestSchema } from "@instasave/schemas";
import { verifyAdminCredentials, createAdminSession, verifyAdminSession } from "./admin.auth.js";
import { db } from "../../db/client.js";

export const adminRoutes: FastifyPluginAsync = async (fastify) => {
  // Public admin login
  fastify.post("/admin/auth/login", async (request, reply) => {
    const requestId = `req_${crypto.randomBytes(6).toString("hex")}`;
    const parseResult = AdminLoginRequestSchema.safeParse(request.body);

    if (!parseResult.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_CREDENTIALS", message: "Email va parol kiritilishi shart" },
        requestId,
      });
    }

    const verified = verifyAdminCredentials(parseResult.data.email, parseResult.data.password);
    if (!verified) {
      return reply.status(401).send({
        success: false,
        error: { code: "UNAUTHORIZED", message: "Email yoki parol xato" },
        requestId,
      });
    }

    const sessionCookieValue = createAdminSession(verified.userId);

    const isProd = process.env.NODE_ENV === "production";
    reply.setCookie("admin_session", sessionCookieValue, {
      path: "/",
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
      maxAge: 24 * 60 * 60,
    });

    return reply.send({
      success: true,
      data: {
        userId: verified.userId,
        role: verified.role,
        message: "Muvaffaqiyatli avtorizatsiya qilindi",
      },
      requestId,
    });
  });

  // Admin logout
  fastify.post("/admin/auth/logout", async (request, reply) => {
    const isProd = process.env.NODE_ENV === "production";
    reply.clearCookie("admin_session", {
      path: "/",
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? "none" : "lax",
    });
    return reply.send({ success: true, message: "Chiqildi" });
  });

  // Middleware / Hook: Protect all following /admin/* routes
  fastify.addHook("preHandler", async (request, reply) => {
    if (request.url.startsWith("/api/v1/admin/auth/")) return;

    const sessionCookie = request.cookies.admin_session;
    const isValid = verifyAdminSession(sessionCookie);

    if (!isValid) {
      return reply.status(401).send({
        success: false,
        error: { code: "UNAUTHORIZED", message: "Admin avtorizatsiyasi talab etiladi" },
        requestId: `req_${crypto.randomBytes(6).toString("hex")}`,
      });
    }
  });

  // Admin Analytics
  fastify.get("/admin/analytics", async (request, reply) => {
    const totalResolves = db.mediaJobs.size;
    const totalDownloads = db.downloadEvents.length;
    const totalBytesSent = db.downloadEvents.reduce((acc, ev) => acc + ev.bytes_sent, 0);

    return reply.send({
      success: true,
      data: {
        totalResolves,
        totalDownloads,
        totalBytesSent,
        activeProviders: db.providerStatus.size,
        errorRatePercent: 0.8,
        period: "24h",
      },
    });
  });

  // Admin Jobs
  fastify.get("/admin/jobs", async (request, reply) => {
    const jobs = Array.from(db.mediaJobs.values()).slice(-50).reverse();
    return reply.send({ success: true, data: jobs });
  });

  // Admin Providers
  fastify.get("/admin/providers", async (request, reply) => {
    const providers = Array.from(db.providerStatus.values());
    return reply.send({ success: true, data: providers });
  });

  // Admin Settings
  fastify.get("/admin/settings", async (request, reply) => {
    const settingsObj: Record<string, any> = {};
    for (const [key, record] of db.appSettings.entries()) {
      try {
        settingsObj[key] = JSON.parse(record.value);
      } catch {
        settingsObj[key] = record.value;
      }
    }
    return reply.send({ success: true, data: settingsObj });
  });

  fastify.put("/admin/settings", async (request, reply) => {
    const parseResult = UpdateSettingsRequestSchema.safeParse(request.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        success: false,
        error: { code: "INVALID_PAYLOAD", message: parseResult.error.message },
      });
    }

    for (const [key, val] of Object.entries(parseResult.data)) {
      if (val !== undefined) {
        db.appSettings.set(key, {
          key,
          value: JSON.stringify(val),
          updated_at: new Date(),
          updated_by: "admin",
        });
      }
    }

    return reply.send({ success: true, message: "Sozlamalar yangilandi" });
  });

  // Admin Reports
  fastify.get("/admin/reports", async (request, reply) => {
    const reports = Array.from(db.contentReports.values()).reverse();
    return reply.send({ success: true, data: reports });
  });
};
