/**
 * Narrow Redis/Valkey cache wrapper — per planstorage.md section 10, cache is
 * used ONLY for: (1) hot-path usage-counter checks, (2) JWKS (handled by
 * `jose`'s own in-memory cache in authAdmin.ts — see note there),
 * (3) file-type policy resolution, (4) dedup sha256 lookup.
 *
 * Gracefully no-ops if REDIS_URL/VALKEY_URL is absent — the service must
 * still start and function (just hits the DB every time) without Redis
 * running. All call sites go through this module; never scattered
 * try/catch around ad-hoc ioredis calls.
 */
import Redis from "ioredis";

const url = process.env.REDIS_URL ?? process.env.VALKEY_URL;

let client: Redis | null = null;
if (url) {
  client = new Redis(url, {
    lazyConnect: false,
    maxRetriesPerRequest: 1,
    retryStrategy: () => null, // don't keep retrying forever if Redis is down
  });
  client.on("error", (err) => {
    console.error("[Storage Cache] Redis error (degrading to no-op):", err.message);
  });
} else {
  console.warn("[Storage Cache] REDIS_URL/VALKEY_URL not set — running without cache (DB hit every time).");
}

export interface CacheClient {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSec: number): Promise<void>;
  del(key: string): Promise<void>;
  incrBy(key: string, delta: number, ttlSec: number): Promise<number | null>;
}

async function safe<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  if (!client) return fallback;
  try {
    return await fn();
  } catch (err) {
    console.error("[Storage Cache] operation failed (degrading to no-op):", err);
    return fallback;
  }
}

export const cache: CacheClient = {
  async get(key) {
    return safe(async () => (await client!.get(key)) as string | null, null);
  },
  async set(key, value, ttlSec) {
    await safe(async () => {
      await client!.set(key, value, "EX", ttlSec);
      return null;
    }, null);
  },
  async del(key) {
    await safe(async () => {
      await client!.del(key);
      return null;
    }, null);
  },
  async incrBy(key, delta, ttlSec) {
    return safe(async () => {
      const val = await client!.incrby(key, delta);
      await client!.expire(key, ttlSec);
      return val;
    }, null);
  },
};

export async function getOrSetJson<T>(
  key: string,
  ttlSec: number,
  loader: () => Promise<T>,
): Promise<T> {
  const cached = await cache.get(key);
  if (cached !== null) {
    try {
      return JSON.parse(cached) as T;
    } catch {
      // fall through to reload on parse failure
    }
  }
  const value = await loader();
  await cache.set(key, JSON.stringify(value), ttlSec);
  return value;
}

export async function invalidate(key: string): Promise<void> {
  await cache.del(key);
}
