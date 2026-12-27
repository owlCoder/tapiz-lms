import { z } from "zod";

const integrationHealthStatusSchema = z.enum(["operational", "degraded", "unavailable", "unknown"]);
const integrationHealthCheckModeSchema = z.enum(["request", "readiness", "liveness", "built_in"]);
const integrationHealthDetailCodeSchema = z.enum([
  "responding",
  "connected",
  "db_fallback",
  "smtp_reachable",
  "provider_reachable",
  "service_responding",
  "service_unreachable",
  "not_configured",
  "readiness_unavailable",
  "readiness_failed",
  "smtp_unreachable",
  "provider_unreachable",
  "probe_failed",
  "local_ics_export",
]);

const integrationHealthComponentSchema = z.object({
  status: integrationHealthStatusSchema,
  checkMode: integrationHealthCheckModeSchema,
  detailCode: integrationHealthDetailCodeSchema,
  latencyMs: z.int().nonnegative().optional(),
});

const healthHistoryEntrySchema = z.object({
  checkedAt: z.string().datetime(),
  components: z.record(z.string(), z.object({
    status: integrationHealthStatusSchema,
    latencyMs: z.int().nonnegative().optional(),
  })),
});

export const healthStatusResultSchema = z.object({
  history: z.array(healthHistoryEntrySchema).optional(),
  overall: z.enum(["operational", "degraded", "outage", "unknown"]),
  checkedAt: z.string().datetime(),
  staleAfterSeconds: z.int().positive(),
  components: z.object({
    api: integrationHealthComponentSchema,
    database: integrationHealthComponentSchema,
    cache: integrationHealthComponentSchema,
    email: integrationHealthComponentSchema,
    storage: integrationHealthComponentSchema,
    pdf: integrationHealthComponentSchema,
    excel: integrationHealthComponentSchema,
    calendar: integrationHealthComponentSchema,
  }),
});

/** Mirrors `healthRoutes.ts`'s `GET /` cached payload's `node` sub-object. */
const nodeInfoSchema = z.object({
  version: z.string(),
  platform: z.string(),
  arch: z.string(),
});

/** Mirrors `healthRoutes.ts`'s `GET /` `database` sub-object. */
const healthDatabaseSchema = z.object({
  status: z.string(),
  latency_ms: z.int().nullable(),
  pool: z.object({
    total: z.int(),
    active: z.int(),
  }),
});

/** Mirrors `healthRoutes.ts`'s `GET /` `cache` sub-object (also reused by `GET /ready`). */
const healthCacheSchema = z.object({
  status: z.string(),
  latency_ms: z.int().nullable(),
});

/** Mirrors `flushHealth()`'s per-worker entry in `healthRoutes.ts`. */
const flushWorkerHealthSchema = z.object({
  lastRun: z.string().nullable(),
  stale: z.boolean(),
});

/** Mirrors `healthRoutes.ts`'s `GET /` `memory` sub-object. */
const healthMemorySchema = z.object({
  rss_mb: z.int(),
  heap_total_mb: z.int(),
  heap_used_mb: z.int(),
  external_mb: z.int(),
});

/** Mirrors `healthRoutes.ts`'s `GET /` `system` sub-object. `cpu_load_avg` is `os.loadavg()` — always a 3-element tuple. */
const healthSystemSchema = z.object({
  cpu_load_avg: z.array(z.number()),
  total_memory_mb: z.int(),
  free_memory_mb: z.int(),
  memory_usage_percent: z.int(),
});

/** Mirrors `healthRoutes.ts`'s `GET /` full response body exactly (super_admin only). */
export const healthFullResultSchema = z.object({
  status: z.enum(["healthy", "unhealthy"]),
  timestamp: z.string(),
  uptime: z.number(),
  service: z.literal("tapiz-rest-api"),
  version: z.string(),
  environment: z.string(),
  node: nodeInfoSchema,
  database: healthDatabaseSchema,
  cache: healthCacheSchema,
  flush: z.record(z.string(), flushWorkerHealthSchema),
  memory: healthMemorySchema,
  system: healthSystemSchema,
});

/** Mirrors `healthRoutes.ts`'s `GET /live` body exactly. Public, no DB/cache dependency. */
export const healthLiveResultSchema = z.object({
  status: z.literal("ok"),
  timestamp: z.string(),
});

/** Mirrors `healthRoutes.ts`'s `GET /ready` body exactly (both the 200 "healthy" and 503 "unhealthy" branches share this shape). */
export const healthReadyResultSchema = z.object({
  status: z.enum(["healthy", "unhealthy"]),
  timestamp: z.string(),
  uptime: z.number(),
  version: z.string(),
  database: z.object({
    status: z.string(),
    latency_ms: z.int().nullable(),
  }),
  cache: healthCacheSchema,
});
