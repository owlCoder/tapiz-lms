export const DATA_QUALITY_STATUSES = ["open", "acknowledged", "resolved", "ignored", "stale"] as const;
export type DataQualityStatus = (typeof DATA_QUALITY_STATUSES)[number];
export const DATA_QUALITY_SEVERITIES = ["low", "medium", "high", "critical"] as const;
export type DataQualitySeverity = (typeof DATA_QUALITY_SEVERITIES)[number];
export const DATA_QUALITY_RUN_STATUSES = ["running", "completed", "failed"] as const;
export type DataQualityRunStatus = (typeof DATA_QUALITY_RUN_STATUSES)[number];

export interface DataQualityScope {
  universityId?: number;
  facultyId?: number;
}

export interface DataQualityRun {
  id: number;
  universityId: number | null;
  facultyId: number | null;
  initiatedBy: number;
  status: DataQualityRunStatus;
  startedAt: Date;
  finishedAt: Date | null;
  summary: { total: number; critical: number; high: number; medium: number; low: number };
  errorCode: string | null;
}

export interface DataQualityException {
  id: number;
  runId: number;
  universityId: number | null;
  facultyId: number | null;
  checkCode: string;
  entityType: string;
  entityId: number | null;
  fingerprint: string;
  severity: DataQualitySeverity;
  details: Record<string, unknown>;
  status: DataQualityStatus;
  assigneeId: number | null;
  resolutionNote: string | null;
  firstSeenAt: Date;
  lastSeenAt: Date;
  resolvedAt: Date | null;
  resolvedBy: number | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface DataQualityExceptionFilters {
  page: number;
  limit: number;
  status?: DataQualityStatus;
  severity?: DataQualitySeverity;
  checkCode?: string;
  entityType?: string;
}
