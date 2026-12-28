import { rateLimiter } from "hono-rate-limiter";
import type { Context } from "hono";

function clientIp(c: Context) {
  return c.req.header("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
}

/**
 * Default limiter for account CRUD — in-memory store (no Redis/Valkey
 * dependency for this small service; degrades to per-instance limits only,
 * which is an acceptable tradeoff at this scale).
 */
export const mailboxRateLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 60,
  standardHeaders: "draft-6",
  keyGenerator: clientIp,
  message: { error: "Too many requests. Please try again later." },
});

/**
 * Stricter limiter for POST /accounts/test-connection specifically — this
 * endpoint attempts a real IMAP/SMTP login against a third-party mail
 * server, so it's a viable password-spraying vector. Keyed by IP + the
 * request body's `username`/`email` (when present) so a spray attack that
 * rotates source IPs but targets one mailbox is still throttled, and one
 * IP hammering many mailboxes is still throttled per-IP. The route reads
 * the body first (Hono caches it), so this second read is free.
 */
export const testConnectionRateLimiter = rateLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-6",
  keyGenerator: async (c: Context) => {
    const ip = clientIp(c);
    try {
      const body = await c.req.json<{ username?: string; email?: string }>();
      const identity = body.username ?? body.email;
      return identity ? `${ip}:${identity}` : ip;
    } catch {
      return ip;
    }
  },
  message: {
    error: "Too many connection test attempts. Please try again later.",
  },
});
