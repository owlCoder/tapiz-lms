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
  } catch {}
}