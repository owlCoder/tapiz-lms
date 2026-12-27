import type { SystemHealthComponent, SystemHealthStatusData, StatusHistoryPoint, SystemStatusComponentKey } from "../models/SystemStatus";
import { useSystemSnapshotStale } from "./useSystemSnapshotStale";

export const CORE_COMPONENTS = ["api", "database", "cache"] as const satisfies readonly SystemStatusComponentKey[];
export const INTEGRATION_COMPONENTS = ["email", "storage", "pdf", "excel", "calendar"] as const satisfies readonly SystemStatusComponentKey[];
const ALL_COMPONENTS: readonly SystemStatusComponentKey[] = [...CORE_COMPONENTS, ...INTEGRATION_COMPONENTS];

type StatusOverall = "loading" | "operational" | "degraded" | "outage" | "unknown";

export interface StatusView {
  overall: StatusOverall;
  component: (key: SystemStatusComponentKey) => SystemHealthComponent;
  /** Past checks of one component, oldest first. */
  history: (key: SystemStatusComponentKey) => StatusHistoryPoint[];
  /** Components that are degraded or unavailable, in display order. */
  affected: SystemStatusComponentKey[];
  /** Server-side check time; never the browser clock. */
  checkedAt: Date | null;
}

const UNKNOWN: SystemHealthComponent = { status: "unknown", checkMode: "request", detailCode: "probe_failed" };
const API_UNREACHABLE: SystemHealthComponent = { status: "unavailable", checkMode: "request", detailCode: "service_unreachable" };

/** Turns the raw health snapshot into what the status page shows, including the failed-request and stale cases. */
export function useStatusView(snapshot: SystemHealthStatusData | undefined, isLoading: boolean, isError: boolean): StatusView {
  const stale = useSystemSnapshotStale(snapshot);

  const component = (key: SystemStatusComponentKey): SystemHealthComponent => {
    // A failed status request only proves the API is unreachable; the rest was never checked.
    if (isError) return key === "api" ? API_UNREACHABLE : UNKNOWN;
    if (stale || !snapshot) return UNKNOWN;
    return snapshot.components[key];
  };

  // Without a stored history (first check, or the cache is down) the current check is all there is.
  const history = (key: SystemStatusComponentKey): StatusHistoryPoint[] => {
    if (!snapshot) return [];
    const past = snapshot.history?.length ? snapshot.history : [{ checkedAt: snapshot.checkedAt, components: snapshot.components }];
    return past.flatMap((entry) => {
      const found = entry.components[key];
      return found ? [{ checkedAt: entry.checkedAt, status: found.status, latencyMs: found.latencyMs }] : [];
    });
  };

  const overall: StatusOverall = isLoading ? "loading" : isError ? "outage" : stale ? "unknown" : snapshot?.overall ?? "unknown";
  const affected = isLoading || stale
    ? []
    : ALL_COMPONENTS.filter((key) => {
      const status = component(key).status;
      return status === "degraded" || status === "unavailable";
    });

  return {
    overall,
    component,
    history,
    affected,
    checkedAt: snapshot && !isError ? new Date(snapshot.checkedAt) : null,
  };
}
