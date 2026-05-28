import { Hono } from "hono";
import os from "os";
import { db, pool } from "../../../Infrastructure/db/index";
import { sql } from "drizzle-orm";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { getAppLogger } from "../../../Infrastructure/logging/appLogger";

export function createHealthRouter(logger: ILogger = getAppLogger()): Hono {
  const router = new Hono();

  router.get("/", async (c) => {
    let dbStatus = "disconnected";
    let dbLatencyMs: number | null = null;
    let poolSize = 0;
    let activeConnections = 0;

    try {
      const start = Date.now();
      await db.execute(sql`SELECT 1`);
      dbLatencyMs = Date.now() - start;
      dbStatus = "connected";
      poolSize = pool.totalCount ?? 0;
      activeConnections = pool.idleCount !== undefined ? pool.totalCount - pool.idleCount : 0;
    } catch (err) {
      dbStatus = "error";
      logger.error("[Health] DB check failed", err);
    }

    return c.json({
      status: dbStatus === "connected" ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      service: "tapiz-rest-api",
      version: process.env.npm_package_version ?? process.env.API_VERSION ?? "1.0.0",
      environment: process.env.NODE_ENV ?? "development",
      node: { version: process.version, platform: os.platform(), arch: os.arch() },
      database: {
        status: dbStatus,
        latency_ms: dbLatencyMs,
        pool: { total: poolSize, active: activeConnections },
      },
      memory: {
        rss_mb: Math.round(process.memoryUsage().rss / 1024 / 1024),
        heap_total_mb: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
        heap_used_mb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        external_mb: Math.round(process.memoryUsage().external / 1024 / 1024),
      },
      system: {
        cpu_load_avg: os.loadavg(),
        total_memory_mb: Math.round(os.totalmem() / 1024 / 1024),
        free_memory_mb: Math.round(os.freemem() / 1024 / 1024),
        memory_usage_percent: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100),
      },
    });
  });

  return router;
}
