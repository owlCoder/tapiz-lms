export type ServiceStatus = "operational" | "degraded" | "outage";

export interface StatusConfig {
  label: string;
  color: string;
  dot: string;
}

export type StatusConfigMap = Record<ServiceStatus, StatusConfig>;

export interface AppInfoHeaderProps {
  healthy: boolean;
  overallConfig: StatusConfig;
}

export interface AppIdentityPanelProps {
  version: string;
}
