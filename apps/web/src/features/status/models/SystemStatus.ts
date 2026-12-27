import type { SystemHealthComponent, SystemHealthStatusData } from "@tapizlabs/sdk/system";

export type { SystemHealthComponent, SystemHealthStatusData };
export type SystemStatusComponentKey = keyof SystemHealthStatusData["components"];

/** One past check of one component. */
export interface StatusHistoryPoint {
  checkedAt: string;
  status: SystemHealthComponent["status"];
  latencyMs?: number;
}
