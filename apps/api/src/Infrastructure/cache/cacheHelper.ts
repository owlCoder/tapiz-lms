import { getValkeyClient } from "./valkeyClient";

export async function getOrSet<T>(
  key: string,
  ttlSeconds: number,
  fetchFn: () => Promise<T>,
): Promise<T> {
  const redis = getValkeyClient();
  try {
    const cached = await redis.get(key);
    if (cached !== null) {
      return JSON.parse(cached) as T;
    }
  } catch {
    //
  }

  const fresh = await fetchFn();
  try {
    await redis.setex(key, ttlSeconds, JSON.stringify(fresh));
  } catch {
    //
  }
  return fresh;
}

export async function invalidate(key: string): Promise<void> {
  try {
    await getValkeyClient().del(key);
  } catch {}
}

export async function invalidatePattern(pattern: string): Promise<void> {
  const redis = getValkeyClient();
  try {
    const keys = await redis.keys(pattern);
    if (keys.length) await redis.del(...keys);
  } catch {}
}