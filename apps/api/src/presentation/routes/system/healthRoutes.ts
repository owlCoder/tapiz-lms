import { Hono } from "hono";
import os from "os";
import { db, pool } from "../../../Infrastructure/db/index";
import { sql } from "drizzle-orm";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { getAppLogger } from "../../../Infrastructure/logging/appLogger";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";
import { getValkeyClient } from "../../../Infrastructure/cache/valkeyClient";
import { getFlushHeartbeats } from "../../../Infrastructure/cache/flushHeartbeat";
import { cacheKey } from "../../../shared/cacheKey";
import { authenticate, authorize } from "../../middleware/auth";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  healthContractManifest,
  healthFullContract,
  healthLiveContract,
  healthReadyContract,
  healthStatusContract,
} from "../../contracts/system/systemContracts";
import { respond } from "../../contracts/respond";
import { createIntegrationHealthService } from "../../../Infrastructure/health/createIntegrationHealthService";
import type { IntegrationHealthService } from "../../../Application/services/system/IntegrationHealthService";

// Short TTL: a 30-min cache reported "healthy" long after an outage started.
// The check is one SELECT 1 + one PING — cheap enough to refresh every 2 min.
const HEALTH_CACHE_TTL = 120;
const HEALTH_CACHE_KEY = cacheKey("health", "full");

// Pending attendance/quiz buffers expire after 72h — if no flush ran in the
// last 6h the external cron is likely broken and must be fixed well before
// buffered data starts expiring.
const FLUSH_STALE_THRESHOLD_MS = 6 * 3600 * 1000;

async function checkValkey(): Promise<{ status: string; latencyMs: number | null }> {
  try {
    const start = Date.now();
    await getValkeyClient().ping();
    return { status: "connected", latencyMs: Date.now() - start };
  } catch {
    return { status: "error", latencyMs: null };
  }
}

async function flushHealth(): Promise<Record<string, { lastRun: string | null; stale: boolean }>> {
  const heartbeats = await getFlushHeartbeats();
  const now = Date.now();
  const entries = Object.entries(heartbeats).map(([worker, lastRun]) => [
    worker,
    // null = no flush since deploy/TTL — unknown rather than provably stale.
    { lastRun, stale: lastRun !== null && now - Date.parse(lastRun) > FLUSH_STALE_THRESHOLD_MS },
  ]);
  return Object.fromEntries(entries);
}

export function createHealthRouter(
  logger: ILogger = getAppLogger(),
  integrationHealthService: IntegrationHealthService = createIntegrationHealthService(db),
): Hono {
  const router = new Hono();

  // Full health — detailed system info, restricted to super_admin. Registered directly
  // (NOT via mountContractRouter/healthContractManifest): `healthFullContract` is deliberately
  // excluded from the manifest because `app.ts` registers a public alias at the same real path
  // (`GET /api/health`) before this router is mounted, shadowing this route in production — see
  // `healthFullContract`'s doc comment in systemContracts.ts. The handler still validates its
  // response shape via `respond()` against that contract for internal consistency; it is simply
  // never reachable through the exported manifest that later gets OpenAPI-registered.
  router.get("/", authenticate, authorize("super_admin"), async (c) => {
    const cached = await getOrSet(HEALTH_CACHE_KEY, HEALTH_CACHE_TTL, async () => {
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

      return {
        dbStatus,
        dbLatencyMs,
        poolSize,
        activeConnections,
        version: process.env.npm_package_version ?? process.env.API_VERSION ?? "1.0.0",
        environment: process.env.NODE_ENV ?? "development",
        node: { version: process.version, platform: os.platform(), arch: os.arch() },
      };
    }).catch(async () => {
      // Valkey down — fall back to live DB check
      let dbStatus = "disconnected";
      let dbLatencyMs: number | null = null;
      try {
        const start = Date.now();
        await db.execute(sql`SELECT 1`);
        dbLatencyMs = Date.now() - start;
        dbStatus = "connected";
      } catch { dbStatus = "error"; }
      return { dbStatus, dbLatencyMs, poolSize: 0, activeConnections: 0,
        version: process.env.npm_package_version ?? "1.0.0",
        environment: process.env.NODE_ENV ?? "development",
        node: { version: process.version, platform: os.platform(), arch: os.arch() },
      };
    });

    // Valkey ping and flush heartbeats are checked live (not cached): they are
    // cheap, and caching the Valkey status inside Valkey would always say "connected".
    const [valkey, flush] = await Promise.all([checkValkey(), flushHealth()]);

    const healthy = cached.dbStatus === "connected";
    return respond(c, healthFullContract, 200, {
      status: healthy ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      service: "tapiz-rest-api",
      version: cached.version,
      environment: cached.environment,
      node: cached.node,
      database: {
        status: cached.dbStatus,
        latency_ms: cached.dbLatencyMs,
        pool: { total: cached.poolSize, active: cached.activeConnections },
      },
      cache: { status: valkey.status, latency_ms: valkey.latencyMs },
      flush,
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

  mountContractRouter(router, healthContractManifest, {
    // Liveness probe — no DB, safe to call frequently.
    healthLive: (c) => respond(c, healthLiveContract, 200, { status: "ok", timestamp: new Date().toISOString() }),

    // Readiness probe — lightweight DB ping. Public. Used by dashboard StatusBar.
    healthReady: async (c) => {
      let dbStatus = "disconnected";
      let dbLatencyMs: number | null = null;
      const [, valkey] = await Promise.all([
        (async () => {
          try {
            const start = Date.now();
            await db.execute(sql`SELECT 1`);
            dbLatencyMs = Date.now() - start;
            dbStatus = "connected";
          } catch (err) {
            dbStatus = "error";
            logger.error("[Health] DB check failed", err);
          }
        })(),
        checkValkey(),
      ]);
      // Readiness is DB-only: with Valkey down the app degrades to DB reads, so
      // we report cache status without failing the probe.
      const healthy = dbStatus === "connected";
      const payload = {
        status: healthy ? ("healthy" as const) : ("unhealthy" as const),
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        version: process.env.npm_package_version ?? process.env.API_VERSION ?? "1.0.0",
        database: { status: dbStatus, latency_ms: dbLatencyMs },
        cache: { status: valkey.status, latency_ms: valkey.latencyMs },
      };
      return healthy
        ? respond(c, healthReadyContract, 200, payload)
        : respond(c, healthReadyContract, 503, payload);
    },

    healthStatus: async (c) => respond(c, healthStatusContract, 200, await integrationHealthService.getSnapshot()),
  });

  return router;
}
