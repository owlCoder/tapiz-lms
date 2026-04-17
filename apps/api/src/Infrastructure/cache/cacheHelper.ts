import { getValkeyClient } from "./valkeyClient";

export async function getOrSet<T>(
  key: string,
  ttlSeconds: number,
  fetchFn: () => Promise<T>,
): Promise<T> {
  console.log(`[CACHE] getOrSet ${key}`);   // uvijek se vidi
  const redis = getValkeyClient();
  try {
    const cached = await redis.get(key);
    if (cached !== null) {
      console.log(`[CACHE HIT] ${key}`);
      return JSON.parse(cached) as T;
    }
    console.log(`[CACHE MISS] ${key} (not in cache)`);  // <-- ovo nedostaje
  } catch (err) {
    console.error(`[CACHE ERROR] ${key}:`, err);
  }

  console.log(`[CACHE] Fetch fresh ${key}`);
  const fresh = await fetchFn();
  console.log(`[CACHE] Store ${key} ttl=${ttlSeconds}s`);
  try {
    await redis.setex(key, ttlSeconds, JSON.stringify(fresh));
  } catch (err) {
    console.error(`[CACHE SET ERROR] ${key}:`, err);
  }
  return fresh;
}

export async function invalidate(key: string): Promise<void> {
  console.log(`[CACHE] invalidate ${key}`);
  try {
    await getValkeyClient().del(key);
  } catch {}
}

export async function invalidatePattern(pattern: string): Promise<void> {
  console.log(`[CACHE] invalidate pattern ${pattern}`);
  const redis = getValkeyClient();
  try {
    const keys = await redis.keys(pattern);
    if (keys.length) await redis.del(...keys);
  } catch {}
}