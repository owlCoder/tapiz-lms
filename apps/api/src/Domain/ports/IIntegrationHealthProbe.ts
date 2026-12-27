export type IntegrationHealthExternalComponent = "email" | "storage" | "pdf" | "excel";

export type IntegrationHealthStatus = "operational" | "degraded" | "unavailable" | "unknown";
type IntegrationHealthCheckMode = "request" | "readiness" | "liveness" | "built_in";
export type IntegrationHealthDetailCode =
  | "responding"
  | "connected"
  | "db_fallback"
  | "smtp_reachable"
  | "provider_reachable"
  | "service_responding"
  | "service_unreachable"
  | "not_configured"
  | "readiness_unavailable"
  | "readiness_failed"
  | "smtp_unreachable"
  | "provider_unreachable"
  | "probe_failed"
  | "local_ics_export";

export interface IntegrationHealthComponent {
  status: IntegrationHealthStatus;
  checkMode: IntegrationHealthCheckMode;
  detailCode: IntegrationHealthDetailCode;
  /** How long the check took; absent where nothing is measured. */
  latencyMs?: number;
}

export interface IIntegrationHealthProbe {
  check(component: IntegrationHealthExternalComponent): Promise<IntegrationHealthComponent>;
}
