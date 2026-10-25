import type { FastifyPluginAsync } from "fastify";
import crypto from "node:crypto";
import { ContentReportRequestSchema } from "@instasave/schemas";
import { db } from "../../db/client.js";

export const reportsRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.post("/reports", async (request, reply) => {
    const requestId = `req_${crypto.randomBytes(6).toString("hex")}`;
    const parseResult = ContentReportRequestSchema.safeParse(request.body);

    if (!parseResult.success) {
      return reply.status(400).send({
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: parseResult.error.errors[0]?.message || "Noto'g'ri ma'lumotlar",
        },
        requestId,
      });
    }

    const reportId = `rep_${crypto.randomBytes(8).toString("hex")}`;
    db.contentReports.set(reportId, {
      id: reportId,
      url: parseResult.data.url,
      category: parseResult.data.category,
      email: parseResult.data.email,
      description: parseResult.data.description,
      status: "pending",
      created_at: new Date(),
    });

    return reply.send({
      success: true,
      data: {
        reportId,
        message: "Murojaatingiz qabul qilindi va 24 soat ichida ko'rib chiqiladi",
      },
      requestId,
    });
  });
};
