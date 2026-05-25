export type ServiceStatus = "operational" | "degraded" | "outage";
export type IncidentStatus = "investigating" | "identified" | "monitoring" | "resolved";
export type IncidentSeverity = "minor" | "major" | "critical";

export interface Service {
  name: string;
  status: ServiceStatus;
  latency: number | null;
}

export interface IncidentUpdate {
  time: string;
  message: string;
}

export interface Incident {
  id: string;
  date: string;
  resolvedAt: string | null;
  title: string;
  severity: IncidentSeverity;
  status: IncidentStatus;
  updates: IncidentUpdate[];
}

export interface StatusData {
  updated_at: string;
  has_active_incident: boolean;
  services: Service[];
  incidents: Incident[];
}
