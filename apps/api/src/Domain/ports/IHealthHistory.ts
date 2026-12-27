import type { IntegrationHealthStatus } from "./IIntegrationHealthProbe";

export interface HealthHistoryEntry {
  checkedAt: string;
  components: Record<string, { status: IntegrationHealthStatus; latencyMs?: number }>;
}

/** The last few health checks, oldest first. Best effort: it never fails a status request. */
export interface IHealthHistory {
  append(entry: HealthHistoryEntry): Promise<void>;
  read(): Promise<HealthHistoryEntry[]>;
}
