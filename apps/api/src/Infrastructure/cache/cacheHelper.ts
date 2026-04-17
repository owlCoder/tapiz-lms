// src/Infrastructure/cache/cacheHelper.ts
import { getValkeyClient } from "./valkeyClient";

/**
 * Returns cached value if present, otherwise calls fetchFn, caches the result, and returns it.
 * On any Valkey error it falls through to fetchFn so the API never breaks due to cache failures.
 */
export async function getOrSet<T>(
  key: string,
  ttlSeconds: number,
  fetchFn: () => Promise<T>,
): Promise<T> {
  const redis = getValkeyClient();
  try {
    const cached = await redis.get(key);
    if (cached !== null) 
    {
      console.log(`[CACHE HIT] ${key} (${Date.now()})`);
      return JSON.parse(cached) as T;
    }
  } catch {
    // Cache miss — fall through to DB
    console.log("CACHE MISS")
  }

  const fresh = await fetchFn();

  try {
    await redis.setex(key, ttlSeconds, JSON.stringify(fresh));
  } catch {
    // Non-fatal — serve result even if we couldn't cache it
  }

  return fresh;
}

/** Delete one key (e.g. on mutation). Safe — never throws. */
export async function invalidate(key: string): Promise<void> {
  try {
    await getValkeyClient().del(key);
  } catch {
    // Non-fatal
  }
}

/** Delete all keys matching a pattern (e.g. "subjects:*"). Safe — never throws. */
export async function invalidatePattern(pattern: string): Promise<void> {
  const redis = getValkeyClient();
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) await redis.del(...keys);
  } catch {
    // Non-fatal
  }
}
