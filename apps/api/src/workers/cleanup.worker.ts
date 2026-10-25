import { db } from "../db/client.js";
import { logger } from "../observability/logger.js";

export function startCleanupWorker(intervalMs: number = 60_000): NodeJS.Timeout {
  logger.info("Cleanup worker started (interval: %d ms)", intervalMs);

  return setInterval(() => {
    try {
      const result = db.cleanupExpired();
      if (result.cleanedJobs > 0) {
        logger.info({ cleanedJobs: result.cleanedJobs }, "Expired media jobs cleaned up");
      }
    } catch (err) {
      logger.error({ err }, "Error in cleanup worker");
    }
  }, intervalMs);
}
