import apiClient from "../../client/apiClient";

export type IntegrationCatalogProvider = "email" | "storage" | "pdf" | "excel" | "calendar";
export type IntegrationCatalogKind = "external_provider" | "built_in_export";
export type IntegrationConfigurationState = "configured" | "not_configured" | "not_applicable" | "unknown";
export type IntegrationConnectionState = "connected" | "degraded" | "disconnected" | "not_configured" | "not_applicable" | "unknown";
export type IntegrationHealthStatus = "operational" | "degraded" | "unavailable" | "unknown";
export type IntegrationHealthDetailCode =
  | "responding" | "connected" | "db_fallback" | "smtp_reachable" | "provider_reachable"
  | "service_responding" | "service_unreachable" | "not_configured" | "readiness_unavailable"
  | "readiness_failed" | "smtp_unreachable" | "provider_unreachable" | "probe_failed" | "local_ics_export";

export interface IntegrationCatalogEntry {
  provider: IntegrationCatalogProvider;
  kind: IntegrationCatalogKind;
  capabilityKeys: string[];
  scopes: string[];
  configurationState: IntegrationConfigurationState;
  connectionState: IntegrationConnectionState;
  healthStatus: IntegrationHealthStatus;
  lastCheckedAt: string;
  lastErrorCode: IntegrationHealthDetailCode | null;
}

export interface IntegrationCatalog {
  checkedAt: string;
  providers: IntegrationCatalogEntry[];
}

export const integrationCatalogService = {
  list: () => apiClient.get<IntegrationCatalog>("/integration-catalog").then((response) => response.data),
};
