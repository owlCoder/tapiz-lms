import { getValkeyClient } from "./valkeyClient";
import { getAppLogger } from "../logging/appLogger";
import { withTimeout } from "../../shared/withTimeout";
import { cacheWithSharedLoad } from "./sharedCacheLoad";

// Mirror cacheHelper's per-op timeout so a slow/unavailable Valkey never blocks
// the request: a queued command that resolves seconds later is worse than a miss.
const VALKEY_OP_TIMEOUT_MS = 250;

function cacheKeyMetadata(key: string): { keyLength: number; namespace: string } {
  return { keyLength: key.length, namespace: key.split(":").slice(0, 2).join(":") };
}

export interface CacheWithFallbackOptions<T> {
  /** Full cache key (already namespaced via cacheKey()). */
  key: string;
  /** TTL written on a cache miss, in seconds. */
  ttlSeconds: number;
  /** Source of truth, invoked on cache miss / parse error / cache down. */
  fetch: () => Promise<T>;
  /** Value -> string for storage. Defaults to JSON.stringify. */
  serialize?: (value: T) => string;
  /** Stored string -> value. Defaults to JSON.parse. May throw on bad data — treated as a miss. */
  deserialize?: (raw: string) => T;
  /** Opt in where every invalidation removes the associated fill lease. */
  coalesce?: boolean;
  /** Snapshot already read by MGET. null is a known miss; undefined performs GET. */
  cachedValue?: string | null;
}

/**
 * Typed cache-with-DB-fallback.
 *
 * - Tries the cache; on hit returns the deserialized value.
 * - On miss, parse error, or any cache failure (Valkey down/timeout), calls `fetch()`.
 * - Writes the fetched value back best-effort (failures are logged at warn, never thrown).
 * - NEVER throws because of a cache error; only `fetch()` rejections propagate.
 *
 * Replaces the hand-rolled `getOrSet(...).catch(() => null)` + manual DB-fallback
 * duplication across services while preserving exact keys and TTLs.
 */
export async function cacheWithFallback<T>(opts: CacheWithFallbackOptions<T>): Promise<T> {
  if (opts.coalesce) return cacheWithSharedLoad(opts);
  const { key, ttlSeconds, fetch } = opts;
  const serialize = opts.serialize ?? ((value: T) => JSON.stringify(value));
  const deserialize = opts.deserialize ?? ((raw: string) => JSON.parse(raw) as T);
  const redis = getValkeyClient();

  try {
    const cached = opts.cachedValue !== undefined
      ? opts.cachedValue
      : await withTimeout(redis.get(key), VALKEY_OP_TIMEOUT_MS, "cache read");
    if (cached !== null) {
      try {
        return deserialize(cached);
      } catch (err) {
        // Corrupt/stale-shape entry: fall through to fetch + rewrite.
        getAppLogger().warn("[cacheWithFallback] deserialize failed, falling back to fetch", { ...cacheKeyMetadata(key), err });
      }
    }
  } catch (err) {
    getAppLogger().warn("[cacheWithFallback] cache get failed, falling back to fetch", { ...cacheKeyMetadata(key), err });
  }

  const fresh = await fetch();
  try {
    await withTimeout(redis.setex(key, ttlSeconds, serialize(fresh)), VALKEY_OP_TIMEOUT_MS, "cache write");
  } catch (err) {
    getAppLogger().warn("[cacheWithFallback] cache write-back failed", { ...cacheKeyMetadata(key), err });
  }
  return fresh;
}
