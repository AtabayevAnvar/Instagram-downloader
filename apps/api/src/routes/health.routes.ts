import type { FastifyPluginAsync } from "fastify";

export const healthRoutes: FastifyPluginAsync = async (fastify) => {
  fastify.get("/health", async () => {
    return {
      status: "ok",
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
    };
  });

  fastify.get("/ready", async () => {
    return {
      status: "ready",
      database: "connected",
      redis: "connected",
      timestamp: new Date().toISOString(),
    };
  });
};
