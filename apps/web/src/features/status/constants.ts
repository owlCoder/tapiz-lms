import type { IncidentSeverity, IncidentStatus, ServiceStatus } from "./types";

export const SVC_COLOR: Record<ServiceStatus, { color: string; bg: string; dot: string }> = {
  operational: { color: "#1D9E75", bg: "rgba(29,158,117,0.12)", dot: "#1D9E75" },
  degraded: { color: "#BA7517", bg: "rgba(186,117,23,0.12)", dot: "#BA7517" },
  outage: { color: "#D4537E", bg: "rgba(212,83,126,0.12)", dot: "#D4537E" },
};

export const INC_COLOR: Record<IncidentStatus, { color: string; bg: string }> = {
  investigating: { color: "#BA7517", bg: "rgba(186,117,23,0.12)" },
  identified: { color: "#BA7517", bg: "rgba(186,117,23,0.12)" },
  monitoring: { color: "#378ADD", bg: "rgba(55,138,221,0.12)" },
  resolved: { color: "#1D9E75", bg: "rgba(29,158,117,0.10)" },
};

export const SEV_COLOR: Record<IncidentSeverity, string> = {
  minor: "#BA7517",
  major: "#D4537E",
  critical: "#D4537E",
};
