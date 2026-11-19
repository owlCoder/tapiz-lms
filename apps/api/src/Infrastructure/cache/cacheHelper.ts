import { getValkeyClient } from "./valkeyClient";
import { getAppLogger } from "../logging/appLogger";
import { cacheWithFallback } from "./cacheWithFallback";
import { cacheFillKey } from "./sharedCacheLoad";

function cacheKeyMetadata(key: string): { keyLength: number; namespace: string } {
  return { keyLength: key.length, namespace: key.split(":").slice(0, 2).join(":") };
}

/**
 * Backwards-compatible cache-aside signature. New callers should use
 * cacheWithFallback directly so cache options and failure semantics stay explicit.
 */
export async function getOrSet<T>(
  key: string,
  ttlSeconds: number,
  fetchFn: () => Promise<T>,
  options: { coalesce?: boolean; cachedValue?: string | null } = {},
): Promise<T> {
  return cacheWithFallback({ key, ttlSeconds, fetch: fetchFn, ...options });
}

export async function invalidate(key: string): Promise<void> {
  try {
    await getValkeyClient().del(key, cacheFillKey(key));
  } catch (error) {
    getAppLogger().warn("[cacheHelper] cache invalidation failed", { ...cacheKeyMetadata(key), error });
  }
}

/** Invalidates multiple keys in a single round-trip instead of one DEL per key. */
export async function invalidateMany(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    await getValkeyClient().del(...new Set(keys.flatMap(key => [key, cacheFillKey(key)])));
  } catch (error) {
    getAppLogger().warn("[cacheHelper] cache invalidation failed", { keyCount: keys.length, error });
  }
}

// O(N) over all Valkey keys — use only on cold/admin paths, never on hot paths.
export async function invalidatePattern(pattern: string): Promise<void> {
  const redis = getValkeyClient();
  try {
    let cursor = "0";
    const collected: string[] = [];
    do {
      const [next, keys] = await redis.scan(cursor, "MATCH", pattern, "COUNT", 100);
      cursor = next;
      collected.push(...keys);
    } while (cursor !== "0");
    // Fill leases share their data key's prefix, so SCAN also sees in-progress misses.
    if (collected.length) await redis.del(...new Set(collected.flatMap(key => [key, cacheFillKey(key)])));
  } catch (error) {
    getAppLogger().warn("[cacheHelper] cache pattern invalidation failed", { patternLength: pattern.length, error });
  }
}
