export type SisProvider = "csv" | "generic_rest";
export type SisRunMode = "preview" | "apply";
export type SisRunStatus = "queued" | "running" | "completed" | "partial" | "failed";
export type SisItemAction = "create" | "update" | "enroll" | "skip" | "conflict" | "error";

export interface SisConnector {
  id: number;
  facultyId: number;
  name: string;
  provider: SisProvider;
  baseUrl: string | null;
  endpointPath: string;
  fieldMapping: Record<string, string>;
  schedule: string | null;
  isActive: boolean;
  cursor: string | null;
  lastTestAt: Date | null;
  lastRunAt: Date | null;
  lastError: string | null;
  createdBy: number;
  createdAt: Date;
  updatedAt: Date;
  /** Internal-only encrypted provider credentials; never serialize to API responses. */
  credentialsCiphertext: string | null;
}

export interface SisExternalMapping {
  id: number;
  connectorId: number;
  entityType: "student" | "subject";
  externalId: string;
  localId: number;
  lastSeenAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface SisSyncRun {
  id: number;
  connectorId: number;
  triggeredBy: number | null;
  mode: SisRunMode;
  status: SisRunStatus;
  cursorBefore: string | null;
  cursorAfter: string | null;
  counts: Record<string, number>;
  startedAt: Date | null;
  completedAt: Date | null;
  error: string | null;
  createdAt: Date;
}

export interface SisSyncItem {
  id: number;
  runId: number;
  entityType: "student" | "enrollment";
  externalId: string;
  action: SisItemAction;
  localId: number | null;
  details: Record<string, unknown>;
  error: string | null;
  createdAt: Date;
}

export interface SisSyncConflict {
  id: number;
  connectorId: number;
  runId: number | null;
  entityType: "student" | "enrollment";
  externalId: string;
  localId: number | null;
  reason: string;
  incoming: Record<string, unknown>;
  current: Record<string, unknown> | null;
  status: "open" | "resolved" | "ignored";
  resolvedBy: number | null;
  resolvedAt: Date | null;
  createdAt: Date;
}
