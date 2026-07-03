import { getValkeyClient } from "./valkeyClient";

const SINGLEFLIGHT_LOCK_TTL_MS = 3000;
const SINGLEFLIGHT_WAIT_MS = 50;
const SINGLEFLIGHT_MAX_WAITS = 20;
const VALKEY_OP_TIMEOUT_MS = 250;

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("valkey_timeout")), timeoutMs);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export async function getOrSet<T>(
  key: string,
  ttlSeconds: number,
  fetchFn: () => Promise<T>,
): Promise<T> {
  const redis = getValkeyClient();
  try {
    const cached = await withTimeout(redis.get(key), VALKEY_OP_TIMEOUT_MS);
    if (cached !== null) {
      return JSON.parse(cached) as T;
    }
  } catch {
    //
  }

  const lockKey = `${key}:lock`;
  try {
    const lock = await withTimeout(
      redis.set(lockKey, "1", "PX", SINGLEFLIGHT_LOCK_TTL_MS, "NX"),
      VALKEY_OP_TIMEOUT_MS,
    );
    if (!lock) {
      // Another request is already fetching the value; wait briefly for cache fill.
      for (let i = 0; i < SINGLEFLIGHT_MAX_WAITS; i++) {
        await new Promise((resolve) => setTimeout(resolve, SINGLEFLIGHT_WAIT_MS));
        const cached = await withTimeout(redis.get(key), VALKEY_OP_TIMEOUT_MS);
        if (cached !== null) return JSON.parse(cached) as T;
      }
    }
  } catch {
    //
  }

  try {
    const fresh = await fetchFn();
    try {
      await withTimeout(redis.setex(key, ttlSeconds, JSON.stringify(fresh)), VALKEY_OP_TIMEOUT_MS);
    } catch {
      //
    }
    return fresh;
  } finally {
    try {
      await withTimeout(redis.del(lockKey), VALKEY_OP_TIMEOUT_MS);
    } catch {
      //
    }
  }
}

export async function invalidate(key: string): Promise<void> {
  try {
    await getValkeyClient().del(key);
  } catch {}
}

/** Invalidates multiple keys in a single round-trip instead of one DEL per key. */
export async function invalidateMany(keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    await getValkeyClient().del(...keys);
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
