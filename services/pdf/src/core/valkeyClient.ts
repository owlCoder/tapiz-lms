import Redis from "ioredis";
import { getAppLogger } from "./appLogger";

let client: Redis | null = null;

export function getValkeyClient(): Redis {
  if (!client) {
    client = new Redis(process.env.VALKEY_URL ?? "redis://localhost:6379", {
      tls: process.env.VALKEY_URL?.startsWith("rediss://") ? {} : undefined,
      lazyConnect: true,
      maxRetriesPerRequest: 0,
      connectTimeout: 3000,
      commandTimeout: 1500,
      enableOfflineQueue: false,
    });

    client.on("error", (err: unknown) => {
      getAppLogger().warn("Valkey unavailable — rate limiter using in-memory fallback", err);
    });
  }
  return client;
}
