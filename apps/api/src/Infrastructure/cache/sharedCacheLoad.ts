import { randomUUID } from "node:crypto";
import { getValkeyClient } from "./valkeyClient";
import { getAppLogger } from "../logging/appLogger";
import { withTimeout } from "../../shared/withTimeout";
import type { CacheWithFallbackOptions } from "./cacheWithFallback";

const OP_TIMEOUT_MS = 250;
const LEASE_MS = 30_000;
export const cacheFillKey = (key: string) => `${key}:__cache_fill`;

// Deleting this lease during invalidation fences old fills across Vercel instances.
const COMMIT = `
if redis.call('GET', KEYS[2]) ~= ARGV[1] then return 0 end
redis.call('SETEX', KEYS[1], ARGV[2], ARGV[3])
redis.call('DEL', KEYS[2])
return 1`;
const RELEASE = `
if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end
return 0`;

interface PendingLoad {
  token: string;
  ready: Promise<boolean>;
  result: Promise<unknown>;
}
// Only in-flight work is shared. Valkey/DB remain the source of truth.
const pending = new Map<string, PendingLoad>();

export async function cacheWithSharedLoad<T>(opts: CacheWithFallbackOptions<T>): Promise<T> {
  const redis = getValkeyClient();
  const leaseKey = cacheFillKey(opts.key);
  const deserialize = opts.deserialize ?? ((raw: string) => JSON.parse(raw) as T);
  let snapshot: [string | null, string | null];
  try {
    const values = await withTimeout(redis.mget(opts.key, leaseKey), OP_TIMEOUT_MS, "shared cache read");
    snapshot = [values[0], values[1]];
  } catch (error) {
    getAppLogger().warn("[sharedCacheLoad] cache unavailable; reading source", { error });
    // Without a trusted lease, neither join an old fill nor populate the cache.
    return opts.fetch();
  }
  if (snapshot[0] !== null) {
    try { return deserialize(snapshot[0]); } catch { /* Replace corrupt entries from the source. */ }
  }

  const existing = pending.get(opts.key);
  if (existing) {
    let sameLease = snapshot[1] === existing.token;
    if (!sameLease && snapshot[1] === null && await existing.ready) {
      // Another request may have read before our SET NX reached Valkey.
      const current = await withTimeout(redis.mget(opts.key, leaseKey), OP_TIMEOUT_MS, "fill lease check").catch(() => null);
      if (current?.[0] != null) {
        try { return deserialize(current[0]); } catch { /* The source replaces corrupt data. */ }
      }
      sameLease = current?.[1] === existing.token;
    }
    if (sameLease) return existing.result as Promise<T>;
  }

  const token = randomUUID();
  const ready = withTimeout(redis.set(leaseKey, token, "PX", LEASE_MS, "NX"), OP_TIMEOUT_MS, "fill lease")
    .then(value => value === "OK").catch(() => false);
  const entry: PendingLoad = { token, ready, result: Promise.resolve(undefined) };
  entry.result = (async () => {
    const ownsLease = await ready;
    let finalized = false;
    try {
      const fresh = await opts.fetch();
      if (ownsLease) {
        try {
          const value = opts.serialize ? opts.serialize(fresh) : JSON.stringify(fresh);
          await withTimeout(redis.eval(COMMIT, 2, opts.key, leaseKey, token, opts.ttlSeconds, value), OP_TIMEOUT_MS, "shared cache write");
          finalized = true;
        } catch (error) {
          getAppLogger().warn("[sharedCacheLoad] cache write failed; returning source value", { error });
        }
      }
      return fresh;
    } finally {
      if (ownsLease && !finalized) {
        await withTimeout(redis.eval(RELEASE, 1, leaseKey, token), OP_TIMEOUT_MS, "fill lease release").catch(() => {});
      }
    }
  })().finally(() => {
    if (pending.get(opts.key) === entry) pending.delete(opts.key);
  });
  pending.set(opts.key, entry);
  return entry.result as Promise<T>;
}
