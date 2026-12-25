
export interface StatusConfig {
  label: string;
  color: string;
  dot: string;
}

export interface AppInfoHeaderProps {
  healthy: boolean;
  overallConfig: StatusConfig;
}

export interface AppIdentityPanelProps {
  version: string;
}
