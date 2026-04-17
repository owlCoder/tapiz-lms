// src/Infrastructure/cache/valkeyClient.ts
import Redis from "ioredis";

let client: Redis | null = null;

export function getValkeyClient(): Redis {
  if (!client) {
    client = new Redis(process.env.VALKEY_URL!, {
      tls: {},               // Aiven always requires TLS
      lazyConnect: true,     // Don't block cold start
      maxRetriesPerRequest: 1,
      connectTimeout: 4000,
      commandTimeout: 2000,
    });

    client.on("error", (err) => {
      console.error("[Valkey] connection error:", err.message);
    });
  }
  return client;
}
