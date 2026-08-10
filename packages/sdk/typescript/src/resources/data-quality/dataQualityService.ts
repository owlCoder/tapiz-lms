import apiClient from "../../client/apiClient";

export type DataQualityStatus = "open" | "acknowledged" | "resolved" | "ignored" | "stale";
export type DataQualitySeverity = "low" | "medium" | "high" | "critical";
export interface DataQualityScope { universityId?: number; facultyId?: number; }
export interface DataQualityRun { id: number; universityId: number | null; facultyId: number | null; initiatedBy: number; status: "running" | "completed" | "failed"; startedAt: string; finishedAt: string | null; summary: { total: number; critical: number; high: number; medium: number; low: number }; errorCode: string | null; }
export interface DataQualityException { id: number; runId: number; universityId: number | null; facultyId: number | null; checkCode: string; entityType: string; entityId: number | null; fingerprint: string; severity: DataQualitySeverity; details: Record<string, unknown>; status: DataQualityStatus; assigneeId: number | null; resolutionNote: string | null; firstSeenAt: string; lastSeenAt: string; resolvedAt: string | null; resolvedBy: number | null; createdAt: string; updatedAt: string; }
export interface DataQualityPage<T> { data: T[]; total: number; page: number; limit: number; totalPages: number; }
export interface DataQualityExceptionFilters extends DataQualityScope { page?: number; limit?: number; status?: DataQualityStatus; severity?: DataQualitySeverity; checkCode?: string; entityType?: string; }

export const dataQualityService = {
  run: (scope: DataQualityScope) => apiClient.post<DataQualityRun>("/data-quality/runs", scope).then((r) => r.data),
  listRuns: (scope: DataQualityScope) => apiClient.get<DataQualityPage<DataQualityRun>>("/data-quality/runs", { params: scope }).then((r) => r.data),
  listExceptions: (filters: DataQualityExceptionFilters) => apiClient.get<DataQualityPage<DataQualityException>>("/data-quality/exceptions", { params: filters }).then((r) => r.data),
  getException: (id: number, scope: DataQualityScope) => apiClient.get<DataQualityException>(`/data-quality/exceptions/${id}`, { params: scope }).then((r) => r.data),
  updateException: (id: number, scope: DataQualityScope, input: { status: Exclude<DataQualityStatus, "open">; resolutionNote?: string | null }) => apiClient.patch<DataQualityException>(`/data-quality/exceptions/${id}`, input, { params: scope }).then((r) => r.data),
  reopenException: (id: number, scope: DataQualityScope) => apiClient.post<DataQualityException>(`/data-quality/exceptions/${id}/reopen`, {}, { params: scope }).then((r) => r.data),
};
