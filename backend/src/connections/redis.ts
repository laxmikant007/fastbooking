import Redis from "ioredis";
import { env } from "@/config/env";
import { logger } from "@/utils/logger";

let client: Redis | null = null;

/** Lazily create a single shared Redis client (ioredis-mock in tests via jest moduleNameMapper). */
export function getRedis(): Redis {
  if (!client) {
    client = new Redis(env.redisUrl, { maxRetriesPerRequest: null, lazyConnect: false });
    client.on("error", (err) => logger.error({ err }, "Redis error"));
  }
  return client;
}

export async function disconnectRedis(): Promise<void> {
  if (client) {
    await client.quit();
    client = null;
  }
}
