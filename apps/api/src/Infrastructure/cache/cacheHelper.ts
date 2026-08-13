import { getValkeyClient } from "./valkeyClient";
import { getAppLogger } from "../logging/appLogger";
import { cacheWithFallback } from "./cacheWithFallback";

function warnCacheFailure(operation: string, error: unknown): void {
  getAppLogger().warn(`[cacheHelper] ${operation} failed`, { error });
}

/**
 * Backwards-compatible cache-aside signature. New callers should use
 * cacheWithFallback directly so cache options and failure semantics stay explicit.
 */
export async function getOrSet<T>(
  key: string,
  ttlSeconds: number,
  fetchFn: () => Promise<T>,
): Promise<T> {
  return cacheWithFallback({ key, ttlSeconds, fetch: fetchFn });
}

export async function invalidate(key: string): Promise<void> {
  try {
    await getValkeyClient().del(key);
  } catch (error) {
    warnCacheFailure("cache invalidation", error);
  }
}

/** Invalidates multiple keys in a single round-trip instead of one DEL per key. */
export async function invalidateMany(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    await getValkeyClient().del(...keys);
  } catch (error) {
    warnCacheFailure("cache invalidation", error);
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
    if (collected.length) await redis.del(...collected);
  } catch (error) {
    warnCacheFailure("cache pattern invalidation", error);
  }
}
