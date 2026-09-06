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

/**
 * Ensures the client has initiated its connection. Required when
 * `lazyConnect: true` + `enableOfflineQueue: false` are both set: without
 * an explicit connect(), the very first command after a cold/recycled
 * serverless instance throws "Connection is closed." before the retry
 * strategy fires. The connect() call is idempotent — ioredis ignores it
 * if the client is already connecting or connected.
 */
async function ensureConnected(c: Redis): Promise<void> {
  if (c.status === "wait" || c.status === "end") {
    await c.connect().catch(() => {
      // Swallow "Redis is already connecting/connected" and other non-fatal
      // errors; if the connection truly fails the subsequent command will
      // propagate the real error via the retry strategy.
    });
  }
}

export async function getReadyValkeyClient(): Promise<Redis> {
  const c = getValkeyClient();
  await ensureConnected(c);
  return c;
}

export function getValkeyClient(): Redis {
  if (client && client.status === "end") {
    client = null;
  }

  if (!client) {
    const url = process.env.VALKEY_URL;
    client = new Redis(url!, {
      // Managed Aiven uses rediss://. A private Valkey container on the VPS uses
      // redis:// inside the Docker network and must not be forced through TLS.
      ...(url?.startsWith("rediss://") ? { tls: { rejectUnauthorized: true } } : {}),
      lazyConnect: true,
      enableReadyCheck: false,
      // Fail fast on burst instead of queuing commands indefinitely.
      // The attendance scan hot-path has its own DB fallback — a queued
      // Valkey command that resolves 30s later is worse than an immediate miss.
      enableOfflineQueue: false,
      maxRetriesPerRequest: 2,
      connectTimeout: 4000,
      // Command timeout: under burst a long wait blocks the event loop, but on a
      // cold/recycled serverless instance the lazy TLS handshake alone can eat most
      // of a short budget before the command itself even starts, causing spurious
      // timeouts on the very first request (e.g. verify-2fa right after login).
      // Callers that need resilience (flushAll, cron) catch and retry at a higher level.
      commandTimeout: 3500,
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
