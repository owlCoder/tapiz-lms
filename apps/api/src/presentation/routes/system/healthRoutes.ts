import { mysqlPoolMetrics } from "../../../Infrastructure/db/poolMetrics";
import { Hono } from "hono";
import os from "os";
import { db, pool } from "../../../Infrastructure/db/index";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { getAppLogger } from "../../../Infrastructure/logging/appLogger";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";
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
import { RUNTIME_KIND, ACTIVE_WRITE_RUNTIME } from "../../../shared/config";

// A production process that doesn't know its own seasonal-runtime identity is running
// fully standby (see shared/config.ts's resolveRuntimeOwnership) — readiness must
// surface that as unhealthy rather than silently reporting healthy while the request-time
// ownership gate rejects everything. Non-production is exempt: both vars unset there is
// the normal dev shape, not a misconfiguration.
function hasRuntimeIdentityMisconfig(): boolean {
  return process.env.NODE_ENV === "production" && (RUNTIME_KIND === null || ACTIVE_WRITE_RUNTIME === null);
}

// Short TTL: a 30-min cache reported "healthy" long after an outage started.
// The check is one SELECT 1 + one PING — cheap enough to refresh every 2 min.
const HEALTH_CACHE_TTL = 120;
const HEALTH_CACHE_KEY = cacheKey("health", "full");

// Pending attendance and quiz submissions never expire; each write schedules its own flush
// (writeBehindFlush.ts). No successful flush in the last 6h means both that path and the
// safety-net cron are failing: accepted writes are waiting instead of being saved.
const FLUSH_STALE_THRESHOLD_MS = 6 * 3600 * 1000;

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
      return {
        poolSize: mysqlPoolMetrics(pool).total,
        activeConnections: mysqlPoolMetrics(pool).active,
        version: process.env.npm_package_version ?? process.env.API_VERSION ?? "1.0.0",
        environment: process.env.NODE_ENV ?? "development",
        node: { version: process.version, platform: os.platform(), arch: os.arch() },
      };
    }).catch(async () => {
      // Valkey down — fall back to live DB check
      logger.warn("[Health] Full health metadata cache failed; using metadata fallback");
      return { poolSize: 0, activeConnections: 0,
        version: process.env.npm_package_version ?? "1.0.0",
        environment: process.env.NODE_ENV ?? "development",
        node: { version: process.version, platform: os.platform(), arch: os.arch() },
      };
    });

    // Valkey ping and flush heartbeats are checked live (not cached): they are
    // cheap, and caching the Valkey status inside Valkey would always say "connected".
    const [core, flush] = await Promise.all([
      integrationHealthService.getCoreReadiness(),
      flushHealth(),
    ]);

    const healthy = core.database.status === "connected";
    return respond(c, healthFullContract, 200, {
      status: healthy ? "healthy" : "unhealthy",
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      service: "tapiz-rest-api",
      version: cached.version,
      environment: cached.environment,
      node: cached.node,
      database: {
        status: core.database.status,
        latency_ms: core.database.latencyMs,
        pool: { total: cached.poolSize, active: cached.activeConnections },
      },
      cache: { status: core.cache.status, latency_ms: core.cache.latencyMs },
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
      const core = await integrationHealthService.getCoreReadiness();
      // Readiness is DB-only: with Valkey down the app degrades to DB reads, so
      // we report cache status without failing the probe. A production process with
      // an unresolved runtime identity (see hasRuntimeIdentityMisconfig) is also
      // reported unhealthy — the request-time ownership gate is already rejecting
      // every unsafe route for it, and readiness should not contradict that.
      const healthy = core.database.status === "connected" && !hasRuntimeIdentityMisconfig();
      const payload = {
        status: healthy ? ("healthy" as const) : ("unhealthy" as const),
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        version: process.env.npm_package_version ?? process.env.API_VERSION ?? "1.0.0",
        database: { status: core.database.status, latency_ms: core.database.latencyMs },
        cache: { status: core.cache.status, latency_ms: core.cache.latencyMs },
      };
      return healthy
        ? respond(c, healthReadyContract, 200, payload)
        : respond(c, healthReadyContract, 503, payload);
    },

    healthStatus: async (c) => respond(c, healthStatusContract, 200, await integrationHealthService.getSnapshot()),
  });

  return router;
}
