import type { Context } from "hono";
import { getAppLogger } from "../core/appLogger";

export function errorHandler(err: unknown, c: Context) {
  getAppLogger().error("Unhandled error", err);
  return c.json({ error: "Interna greška servera" }, 500);
}
