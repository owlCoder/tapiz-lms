import type {
  IntegrationHealthDetailCode,
  IntegrationHealthStatus,
} from "../../ports/IIntegrationHealthProbe";

export const INTEGRATION_CATALOG_PROVIDERS = ["email", "storage", "pdf", "excel", "calendar"] as const;
export type IntegrationCatalogProvider = (typeof INTEGRATION_CATALOG_PROVIDERS)[number];

export const INTEGRATION_CATALOG_KINDS = ["external_provider", "built_in_export"] as const;
export type IntegrationCatalogKind = (typeof INTEGRATION_CATALOG_KINDS)[number];

export const INTEGRATION_CONFIGURATION_STATES = ["configured", "not_configured", "not_applicable", "unknown"] as const;
export type IntegrationConfigurationState = (typeof INTEGRATION_CONFIGURATION_STATES)[number];

export type IntegrationConnectionState =
  | "connected"
  | "degraded"
  | "disconnected"
  | "not_configured"
  | "not_applicable"
  | "unknown";

export interface IntegrationCatalogEntry {
  provider: IntegrationCatalogProvider;
  kind: IntegrationCatalogKind;
  /** Stable, non-secret keys for UI-localized human-readable capabilities. */
  capabilityKeys: string[];
  /** Capabilities only. Provider credentials, URLs and opaque secrets never enter this DTO. */
  scopes: string[];
  configurationState: IntegrationConfigurationState;
  connectionState: IntegrationConnectionState;
  healthStatus: IntegrationHealthStatus;
  lastCheckedAt: string;
  lastErrorCode: IntegrationHealthDetailCode | null;
}

export interface IntegrationCatalogDto {
  checkedAt: string;
  providers: IntegrationCatalogEntry[];
}
