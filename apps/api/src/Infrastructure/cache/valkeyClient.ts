import Redis from "ioredis";
import type { ILogger } from "../../Domain/ports/ILogger";
import { getAppLogger } from "../logging/appLogger";

let client: Redis | null = null;
let valkeyLogger: ILogger | null = null;

export function setValkeyLogger(logger: ILogger): void {
  valkeyLogger = logger;
}

/**
 * Test seam: inject a fake client (or reset with `null` to force lazy re-creation).
 * Mirrors `setValkeyLogger` / `setAppLogger`. Not used by production code.
 */
export function setValkeyClient(instance: Redis | null): void {
  client = instance;
}

export function getValkeyClient(): Redis {
  if (!client) {
    client = new Redis(process.env.VALKEY_URL!, {
      tls: { rejectUnauthorized: true },
      lazyConnect: true,
      enableReadyCheck: false,
      // Fail fast on burst instead of queuing commands indefinitely.
      // The attendance scan hot-path has its own DB fallback — a queued
      // Valkey command that resolves 30s later is worse than an immediate miss.
      enableOfflineQueue: false,
      maxRetriesPerRequest: 2,
      connectTimeout: 4000,
      // Tighter command timeout: under burst a 3s wait blocks the event loop.
      // Callers that need resilience (flushAll, cron) catch and retry at a higher level.
      commandTimeout: 1500,
      retryStrategy: (times: number) => {
        // Exponential backoff capped at 5s; stop retrying after 8 attempts (~30s total).
        if (times > 8) return null;
        return Math.min(100 * 2 ** times, 5000);
      },
      reconnectOnError: (err) => err.message.includes("READONLY") || err.message.includes("NR_CLOSED"),
    });

    client.on("error", (err: Error) => {
      (valkeyLogger ?? getAppLogger()).error("[Valkey] connection error", err.message);
    });
  }
  return client;
}

/**
 * Graceful shutdown (Docker/long-running mode). No-op if the client was never
 * created; `disconnect()` for a lazy client that never connected — `quit()`
 * would first open a connection just to close it.
 */
export async function closeValkeyClient(): Promise<void> {
  if (!client) return;
  const instance = client;
  client = null;
  if (instance.status === "wait" || instance.status === "end") instance.disconnect();
  else await instance.quit().catch(() => instance.disconnect());
}
