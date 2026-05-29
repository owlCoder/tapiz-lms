import apiClient from "../../../services/apiClient";
import type { AuditPageResult } from "../models/auditModels";

const BASE = "/audit";

export const auditService = {
  getAll: (page = 1, limit = 50, action?: string, facultyId?: number) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (action) params.set("action", action);
    if (facultyId) params.set("facultyId", String(facultyId));
    return apiClient.get<AuditPageResult>(`${BASE}?${params}`);
  },

  getForFaculty: (page = 1, limit = 50, action?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (action) params.set("action", action);
    return apiClient.get<AuditPageResult>(`${BASE}/faculty?${params}`);
  },

  purgeOld: () => apiClient.delete<{ deleted: number }>(`${BASE}/purge`),
};
