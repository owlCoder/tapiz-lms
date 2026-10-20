import Redis from "ioredis";
import type { ILogger } from "../../Domain/ports/ILogger";
import { getAppLogger } from "../logging/appLogger";

let client: Redis | null = null;
let valkeyLogger: ILogger | null = null;
let injectedClient = false;
let lastUsedAt = 0;

/**
 * A Vercel instance can sit frozen for minutes with its Valkey socket open. Aiven closes idle
 * connections after 300s (`valkey_timeout`), and after a thaw ioredis still believes the socket is
 * live, so the first commands fail or hang until `commandTimeout` and every hot path falls back to
 * Postgres at once. A load test reproduced exactly that: the burst after a quiet spell turned into
 * 500s. After this much inactivity the client is replaced, and commands queue across the fresh
 * handshake instead. Well below the 300s server timeout on purpose: NAT/idle drops can be sooner.
 */
const STALE_AFTER_MS = 60_000;

export function setValkeyLogger(logger: ILogger): void {
  valkeyLogger = logger;
}

/**
 * Test seam: inject a fake client (or reset with `null` to force lazy re-creation).
 * Mirrors `setValkeyLogger` / `setAppLogger`. Not used by production code.
 */
export function setValkeyClient(instance: Redis | null): void {
  client = instance;
  injectedClient = instance !== null;
  lastUsedAt = 0;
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
  const now = Date.now();
  if (client && client.status === "end") {
    client = null;
  } else if (client && !injectedClient && lastUsedAt > 0 && now - lastUsedAt > STALE_AFTER_MS) {
    // Nothing can be in flight on a client unused for this long, so dropping it is safe.
    client.disconnect();
    client = null;
  }
  lastUsedAt = now;

  if (!client) {
    const url = process.env.VALKEY_URL;
    client = new Redis(url!, {
      // Managed Aiven uses rediss://. A private Valkey container on the VPS uses
      // redis:// inside the Docker network and must not be forced through TLS.
      ...(url?.startsWith("rediss://") ? { tls: { rejectUnauthorized: true } } : {}),
      lazyConnect: true,
      enableReadyCheck: false,
      // Queue only while (re)connecting from a healthy state (see the
      // ready/reconnecting/error handlers below), then fail fast. With the queue off from the
      // start, every command sent during a cold instance's TLS handshake was
      // rejected instantly ("Stream isn't writeable"), pushing the first burst of
      // QR scans on each new instance onto the multi-query DB fallback — exactly
      // when the Postgres connection budget is tightest. Queued commands are
      // still bounded by commandTimeout below.
      enableOfflineQueue: true,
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

    // Queue only while (re)connecting from a healthy state: the first connect, and the
    // reconnect after the server drops an idle connection (Aiven `valkey_timeout`, 300s),
    // which a warm instance hits on its next burst. Once a connection attempt fails,
    // revert to fail-fast: during a real outage a queued command that resolves seconds
    // later is worse than an immediate miss, because every hot path has a DB fallback.
    const instance = client;
    let healthy = true;
    const setOfflineQueue = (enabled: boolean) => { instance.options.enableOfflineQueue = enabled; };
    client.on("ready", () => { healthy = true; setOfflineQueue(false); });
    client.on("reconnecting", () => { if (healthy) setOfflineQueue(true); });
    client.on("error", (err: Error) => {
      healthy = false;
      setOfflineQueue(false);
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
  const externallyOwned = injectedClient;
  client = null;
  injectedClient = false;
  // Injected clients belong to their caller; test doubles need not implement quit().
  if (externallyOwned) return;
  if (instance.status === "wait" || instance.status === "end") instance.disconnect();
  else await instance.quit().catch(() => instance.disconnect());
}
