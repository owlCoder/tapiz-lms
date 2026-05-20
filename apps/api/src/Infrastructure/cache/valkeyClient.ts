// src/Infrastructure/cache/valkeyClient.ts
import Redis from "ioredis";

let client: Redis | null = null;

export function getValkeyClient(): Redis {
  if (!client) {
    client = new Redis(process.env.VALKEY_URL!, {
      tls: {},
      lazyConnect: false,
      enableReadyCheck: false,
      maxRetriesPerRequest: 3,
      connectTimeout: 4000,
      commandTimeout: 3000,
      reconnectOnError: (err) => err.message.includes("READONLY") || err.message.includes("NR_CLOSED"),
    });

    client.on("error", (err: Error) => {
      console.error("[Valkey] connection error:", err.message);
    });
  }
  return client;
}
