import { getValkeyClient } from "./valkeyClient";

export async function getOrSet<T>(
  key: string,
  ttlSeconds: number,
  fetchFn: () => Promise<T>,
): Promise<T> {
  console.log(`[CACHE] getOrSet called for key: ${key}`);  // <-- Dodano

  const redis = getValkeyClient();
  try {
    const cached = await redis.get(key);
    if (cached !== null) {
      console.log(`[CACHE HIT] ${key}`);
      return JSON.parse(cached) as T;
    }
    console.log(`[CACHE MISS] ${key} (no value in cache)`);  // <-- Ispravljeno
  } catch (err) {
    console.error(`[CACHE ERROR] ${key}:`, err);
  }

  console.log(`[CACHE] Fetching fresh data for ${key}...`);
  const fresh = await fetchFn();
  console.log(`[CACHE] Fetched fresh data for ${key}, storing with TTL ${ttlSeconds}s`);

  try {
    await redis.setex(key, ttlSeconds, JSON.stringify(fresh));
    console.log(`[CACHE] Stored ${key}`);
  } catch (err) {
    console.error(`[CACHE SET ERROR] ${key}:`, err);
  }

  return fresh;
}

export async function invalidate(key: string): Promise<void> {
  console.log(`[CACHE] Invalidating key: ${key}`);
  try {
    await getValkeyClient().del(key);
  } catch (err) {
    console.error(`[CACHE] Invalidate error for ${key}:`, err);
  }
}

export async function invalidatePattern(pattern: string): Promise<void> {
  console.log(`[CACHE] Invalidating pattern: ${pattern}`);
  const redis = getValkeyClient();
  try {
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      console.log(`[CACHE] Deleting keys: ${keys.join(', ')}`);
      await redis.del(...keys);
    } else {
      console.log(`[CACHE] No keys found for pattern ${pattern}`);
    }
  } catch (err) {
    console.error(`[CACHE] Invalidate pattern error for ${pattern}:`, err);
  }
}