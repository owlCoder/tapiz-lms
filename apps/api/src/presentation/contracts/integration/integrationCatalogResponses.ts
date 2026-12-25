import { z } from "zod";

const providerSchema = z.enum(["email", "storage", "pdf", "excel", "calendar"]);
const kindSchema = z.enum(["external_provider", "built_in_export"]);
const healthStatusSchema = z.enum(["operational", "degraded", "unavailable", "unknown"]);
const connectionStateSchema = z.enum(["connected", "degraded", "disconnected", "not_configured", "not_applicable", "unknown"]);
const configurationStateSchema = z.enum(["configured", "not_configured", "not_applicable", "unknown"]);
const detailCodeSchema = z.enum([
  "responding", "connected", "db_fallback", "smtp_reachable", "provider_reachable",
  "service_responding", "service_unreachable", "not_configured", "readiness_unavailable",
  "readiness_failed", "smtp_unreachable", "provider_unreachable", "probe_failed", "local_ics_export",
]);

export const integrationCatalogEntrySchema = z.object({
  provider: providerSchema,
  kind: kindSchema,
  capabilityKeys: z.array(z.string().min(1).max(64)).max(16),
  scopes: z.array(z.string().min(1).max(64)).max(16),
  configurationState: configurationStateSchema,
  connectionState: connectionStateSchema,
  healthStatus: healthStatusSchema,
  lastCheckedAt: z.string().datetime({ offset: true }),
  lastErrorCode: detailCodeSchema.nullable(),
});

export const integrationCatalogResponseSchema = z.object({
  checkedAt: z.string().datetime({ offset: true }),
  providers: z.array(integrationCatalogEntrySchema),
});
