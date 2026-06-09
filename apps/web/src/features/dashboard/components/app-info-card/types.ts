import type { StatusData } from "@tapizlabs/sdk/resources/dashboard/statusService";

export type ServiceStatus = "operational" | "degraded" | "outage";

export interface StatusConfig {
  label: string;
  color: string;
  dot: string;
}

export type StatusConfigMap = Record<ServiceStatus, StatusConfig>;

export interface StatusDotProps {
  dot: string;
  animate?: boolean;
  status: ServiceStatus;
}

export interface AppInfoHeaderProps {
  allOk: boolean;
  anyDown: boolean;
  overallConfig: StatusConfig;
  overallStatus: ServiceStatus;
  status: StatusData | null;
}

export interface ServiceStatusPanelProps {
  status: StatusData | null;
  statusConfig: StatusConfigMap;
  visibleServices: StatusData["services"];
}

export interface AppIdentityPanelProps {
  version: string;
}
