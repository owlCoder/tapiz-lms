import { rateLimiter, RedisStore } from "hono-rate-limiter";
import { getValkeyClient } from "../../Infrastructure/cache/valkeyClient";

/**
 * ioredis uses `client.script('LOAD', script)` rather than `scriptLoad()`,
 * and its evalsha spreads keys+args positionally. This thin adapter bridges
 * the two so we can reuse the existing Valkey singleton.
 */
function makeRedisStore(prefix: string) {
  const redis = getValkeyClient();

  const client = {
    scriptLoad: (script: string): Promise<string> =>
      (redis.script("LOAD", script) as Promise<string>),

    // hono-rate-limiter passes keys[] and args[] separately; ioredis wants them
    // spread after numkeys as (string | Buffer | number)[]
    evalsha: <TArgs extends unknown[], TData = unknown>(
      sha1: string,
      keys: string[],
      args: TArgs,
    ): Promise<TData> => {
      const flatArgs = [...(args as (string | number)[])];
      return redis.evalsha(
        sha1,
        keys.length,
        ...(keys as (string | Buffer | number)[]),
        ...flatArgs,
      ) as Promise<TData>;
    },

    decr: (key: string): Promise<number> => redis.decr(key),
    del: (key: string): Promise<number> => redis.del(key),
  };

  return new RedisStore({ client, prefix });
}

/**
 * Per-IP rate limiter for POST /auth/login.
 * 10 attempts per 15 minutes.
 */
export const loginRateLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-6",
  keyGenerator: (c) =>
    c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown",
  message: { message: "Previše pokušaja prijave. Pokušajte ponovo za 15 minuta." },
  store: makeRedisStore("rl:login:"),
});

/**
 * Stricter per-IP+email limiter for POST /auth/verify-2fa.
 * 5 attempts per 15 minutes — codes are short-lived so fewer retries are needed.
 */
export const twoFaRateLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-6",
  keyGenerator: async (c) => {
    const ip =
      c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
    try {
      const body = await c.req.json();
      const email = typeof body?.email === "string" ? body.email : "";
      return `${ip}:${email}`;
    } catch {
      return ip;
    }
  },
  message: { message: "Previše pokušaja verifikacije. Pokušajte ponovo za 15 minuta." },
  store: makeRedisStore("rl:2fa:"),
});
