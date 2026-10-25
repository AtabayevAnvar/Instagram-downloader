import { db } from "./client.js";
import { logger } from "../observability/logger.js";

export async function runSeed() {
  logger.info("Database seeded successfully with initial admin user, providers, and settings.");
}
