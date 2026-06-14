import type { Context } from "hono";

export function errorHandler(err: unknown, c: Context) {
  console.error("[Storage Service] Unhandled error:", err);
  return c.json(
    { error: "Interna greška servera" },
    500,
  );
}
