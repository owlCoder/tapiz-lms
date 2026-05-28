import { Hono } from "hono";
import { db } from "../../../Infrastructure/db/index";
import { sql } from "drizzle-orm";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { getAppLogger } from "../../../Infrastructure/logging/appLogger";

export function createHealthRouter(logger: ILogger = getAppLogger()): Hono {
  const router = new Hono();

  // Public liveness probe — no DB, safe to call frequently.
  // Also handles legacy GET /health (no sub-path) used by the dashboard.
  router.get("/", (c) => c.json({ status: "ok", timestamp: new Date().toISOString() }));
  router.get("/live", (c) => c.json({ status: "ok", timestamp: new Date().toISOString() }));

  // Readiness probe — hits DB; for internal/monitoring use only.
  router.get("/ready", async (c) => {
    let dbStatus = "disconnected";
    let dbLatencyMs: number | null = null;

    try {
      const start = Date.now();
      await db.execute(sql`SELECT 1`);
      dbLatencyMs = Date.now() - start;
      dbStatus = "connected";
    } catch (err) {
      dbStatus = "error";
      logger.error("[Health] DB check failed", err);
    }

    const healthy = dbStatus === "connected";
    return c.json({
      status: healthy ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      database: { status: dbStatus, latency_ms: dbLatencyMs },
    }, healthy ? 200 : 503);
  });

  return router;
}
