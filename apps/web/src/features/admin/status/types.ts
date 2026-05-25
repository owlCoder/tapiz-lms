export type Severity = "minor" | "major" | "critical";
export type Status = "investigating" | "identified" | "monitoring" | "resolved";

export type Langs = {
  en?: string;
  fr?: string;
  hu?: string;
  "sr-Cyrl"?: string;
};

export interface IncidentUpdate {
  id: number;
  message: string;
  translations: Langs;
  createdAt: string;
}

export interface Incident {
  id: number;
  displayId: string;
  title: string;
  translations: Langs;
  severity: Severity;
  status: Status;
  createdAt: string;
  resolvedAt: string | null;
  updates: IncidentUpdate[];
}
