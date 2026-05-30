import apiClient from "../../../services/apiClient";
import type { AuditPageResult } from "../models/auditModels";

const BASE = "/audit";

export const auditService = {
  getAll: (page = 1, limit = 50, action?: string, universityId?: number, facultyId?: number) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (action)       params.set("action", action);
    if (universityId) params.set("universityId", String(universityId));
    if (facultyId)    params.set("facultyId", String(facultyId));
    return apiClient.get<AuditPageResult>(`${BASE}?${params}`);
  },

  getForMyFaculty: (page = 1, limit = 50, action?: string) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (action) params.set("action", action);
    return apiClient.get<AuditPageResult>(`${BASE}/my-faculty?${params}`);
  },

  purgeOld: () => apiClient.delete<{ deleted: number }>(`${BASE}/purge`),
};
