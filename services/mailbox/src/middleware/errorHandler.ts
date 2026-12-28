import type { Context } from "hono";

export function errorHandler(err: unknown, c: Context) {
  console.error("[Mailbox Service] Unhandled error:", err);
  return c.json({ error: "Internal server error" }, 500);
}
