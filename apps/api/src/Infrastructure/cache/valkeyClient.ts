// src/Infrastructure/cache/valkeyClient.ts
import Redis from "ioredis";
import type { ILogger } from "@Domain/ports/ILogger";
import { getAppLogger } from "@Infrastructure/logging/appLogger";

let client: Redis | null = null;
let valkeyLogger: ILogger | null = null;

export function setValkeyLogger(logger: ILogger): void {
  valkeyLogger = logger;
}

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
      (valkeyLogger ?? getAppLogger()).error("[Valkey] connection error", err.message);
    });
  }
  return client;
}
