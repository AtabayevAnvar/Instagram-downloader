import { buildApp } from "./app.js";
import { env } from "./config/env.js";
import { logger } from "./observability/logger.js";
import { startCleanupWorker } from "./workers/cleanup.worker.js";

async function start() {
  try {
    const app = await buildApp();
    const cleanupTimer = startCleanupWorker(60_000);

    const address = await app.listen({
      port: env.PORT,
      host: env.HOST,
    });

    logger.info(`🚀 InstaSave API Server running at ${address}`);
    logger.info(`📚 Swagger OpenAPI documentation at ${address}/docs`);

    const shutdown = async (signal: string) => {
      logger.info(`Received ${signal}, shutting down gracefully...`);
      clearInterval(cleanupTimer);
      await app.close();
      process.exit(0);
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (err) {
    logger.fatal({ err }, "Fatal startup error");
    process.exit(1);
  }
}

start();
