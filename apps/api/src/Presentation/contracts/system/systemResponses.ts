import { z } from "zod";

export const integrationHealthStatusSchema = z.enum(["operational", "degraded", "unavailable", "unknown"]);
export const integrationHealthCheckModeSchema = z.enum(["request", "readiness", "liveness", "built_in"]);
export const integrationHealthDetailCodeSchema = z.enum([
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

export const integrationHealthComponentSchema = z.object({
  status: integrationHealthStatusSchema,
  checkMode: integrationHealthCheckModeSchema,
  detailCode: integrationHealthDetailCodeSchema,
});

export const healthStatusResultSchema = z.object({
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
export const nodeInfoSchema = z.object({
  version: z.string(),
  platform: z.string(),
  arch: z.string(),
});

/** Mirrors `healthRoutes.ts`'s `GET /` `database` sub-object. */
export const healthDatabaseSchema = z.object({
  status: z.string(),
  latency_ms: z.int().nullable(),
  pool: z.object({
    total: z.int(),
    active: z.int(),
  }),
});

/** Mirrors `healthRoutes.ts`'s `GET /` `cache` sub-object (also reused by `GET /ready`). */
export const healthCacheSchema = z.object({
  status: z.string(),
  latency_ms: z.int().nullable(),
});

/** Mirrors `flushHealth()`'s per-worker entry in `healthRoutes.ts`. */
export const flushWorkerHealthSchema = z.object({
  lastRun: z.string().nullable(),
  stale: z.boolean(),
});

/** Mirrors `healthRoutes.ts`'s `GET /` `memory` sub-object. */
export const healthMemorySchema = z.object({
  rss_mb: z.int(),
  heap_total_mb: z.int(),
  heap_used_mb: z.int(),
  external_mb: z.int(),
});

/** Mirrors `healthRoutes.ts`'s `GET /` `system` sub-object. `cpu_load_avg` is `os.loadavg()` — always a 3-element tuple. */
export const healthSystemSchema = z.object({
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

/** Mirrors `maintenanceRoutes.ts`'s shared `{isActive, expiresAt, activatedBy, scheduled*}` shape across `/status` (both branches), `/start`, `/stop`. */
export const maintenanceStateResultSchema = z.object({
  isActive: z.boolean(),
  expiresAt: z.int().nullable(),
  activatedBy: z.int().nullable(),
  scheduledStartAt: z.int().nullable(),
  scheduledDurationMinutes: z.int().nullable(),
  scheduledMessage: z.string().nullable(),
});

/** Mirrors `maintenanceRoutes.ts`'s `POST /stop` body exactly — narrower than `/status`/`/start`, no `expiresAt`/`activatedBy`. */
export const maintenanceStoppedResultSchema = z.object({
  isActive: z.literal(false),
});

/** Mirrors `maintenanceRoutes.ts`'s `POST /schedule` body exactly. */
export const maintenanceScheduledResultSchema = z.object({
  scheduledStartAt: z.int(),
  scheduledDurationMinutes: z.int(),
  scheduledMessage: z.string().nullable(),
});

/** Mirrors `maintenanceRoutes.ts`'s `POST /schedule/cancel` body exactly. */
export const maintenanceScheduleCancelledResultSchema = z.object({
  scheduled: z.literal(false),
});
