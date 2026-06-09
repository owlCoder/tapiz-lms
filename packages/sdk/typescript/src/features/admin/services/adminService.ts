import apiClient from "../../../services/apiClient";

const BASE = "/admin";
const INST = "/institutions";

export const adminService = {
  // ── Institutions ──────────────────────────────────────────────────────────
  getUniversities: () => apiClient.get(`${BASE}/universities`),
  getUniversity: (id: number) => apiClient.get(`${BASE}/universities/${id}`),
  createUniversity: (data: { name: string; shortName: string; city?: string | null }) =>
    apiClient.post(`${BASE}/universities`, data),
  updateUniversity: (id: number, data: { name?: string; shortName?: string; city?: string | null; plan?: string; licenseActive?: boolean; licenseExpiresAt?: string | null }) =>
    apiClient.patch(`${BASE}/universities/${id}`, data),
  deleteUniversity: (id: number) => apiClient.delete(`${BASE}/universities/${id}`),
  getFaculties: (universityId: number) => apiClient.get(`${BASE}/faculties?universityId=${universityId}`),

  // Departments & Chairs (via institutions admin routes)
  getDepartmentsByFaculty: (facId: number) => apiClient.get(`${INST}/admin/faculties/${facId}/departments`),
  createDepartment: (data: { facultyId: number; name: string; shortName?: string }) =>
    apiClient.post(`${INST}/admin/departments`, data),
  updateDepartment: (id: number, data: { name: string; shortName?: string }) =>
    apiClient.patch(`${INST}/admin/departments/${id}`, data),
  archiveDepartment: (id: number, isActive: boolean) =>
    apiClient.patch(`${INST}/admin/departments/${id}/archive`, { isActive }),
  getChairsByDepartment: (deptId: number) => apiClient.get(`${INST}/admin/departments/${deptId}/chairs`),
  createChair: (data: { departmentId: number; name: string; shortName?: string }) =>
    apiClient.post(`${INST}/admin/chairs`, data),
  updateChair: (id: number, data: { name: string; shortName?: string }) =>
    apiClient.patch(`${INST}/admin/chairs/${id}`, data),
  archiveChair: (id: number, isActive: boolean) =>
    apiClient.patch(`${INST}/admin/chairs/${id}/archive`, { isActive }),

  // Faculty CRUD
  createFaculty: (data: object) => apiClient.post(`${INST}/admin/faculties`, data),
  updateFaculty: (id: number, data: { name: string; shortName: string }) =>
    apiClient.patch(`${INST}/admin/faculties/${id}`, data),
  deleteFaculty: (id: number) => apiClient.delete(`${INST}/admin/faculties/${id}`),
  setFacultyLicense: (id: number, data: object) => apiClient.patch(`${INST}/admin/faculties/${id}/license`, data),
  uploadFacultyLogo: (id: number, data: { logoBase64: string }) =>
  apiClient.post(`${BASE}/faculties/${id}/logo`, data),
  deleteFacultyLogo: (id: number) => apiClient.delete(`${BASE}/faculties/${id}/logo`),

  // ── Assistants ────────────────────────────────────────────────────────────
  getAssistants: (page = 1, limit = 25, search = "", universityId?: number | null, facultyId?: number | null) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit), search });
    if (universityId) params.set("universityId", String(universityId));
    if (facultyId) params.set("facultyId", String(facultyId));
    return apiClient.get(`${BASE}/assistants?${params}`);
  },
  getAssistant: (id: number) => apiClient.get(`${BASE}/assistants/${id}`),
  updateAssistantPlan: (id: number, plan: string, planExpiresAt?: string | null) =>
    apiClient.patch(`${BASE}/assistants/${id}/plan`, { plan, planExpiresAt }),
  updateAssistantInstitution: (id: number, data: object) =>
    apiClient.patch(`${BASE}/assistants/${id}/institution`, data),
  activateAssistant: (id: number, isActive: boolean) =>
    apiClient.patch(`${BASE}/assistants/${id}/activate`, { isActive }),

  // ── Students ──────────────────────────────────────────────────────────────
  getStudents: (page = 1, limit = 25, search = "", universityId?: number | null, facultyId?: number | null, smer?: string | null) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit), search });
    if (universityId) params.set("universityId", String(universityId));
    if (facultyId) params.set("facultyId", String(facultyId));
    if (smer?.trim()) params.set("smer", smer.trim().toUpperCase());
    return apiClient.get(`${BASE}/students?${params}`);
  },
  activateStudent: (id: number, isActive: boolean) =>
    apiClient.patch(`${BASE}/students/${id}/activate`, { isActive }),
  updateStudentFaculty: (id: number, universityId: number | null, facultyId: number | null) =>
    apiClient.patch(`${BASE}/students/${id}/faculty`, { universityId, facultyId }),

  // ── Faculty Managers ──────────────────────────────────────────────────────
  getFacultyManagers: () => apiClient.get(`${BASE}/faculty-managers`),
  getFacultyManagersByFaculty: (facId: number) => apiClient.get(`${BASE}/faculties/${facId}/managers`),
  createFacultyManager: (data: object) => apiClient.post(`${BASE}/faculty-managers`, data),
  updateFacultyManager: (id: number, data: object) => apiClient.patch(`${BASE}/faculty-managers/${id}`, data),
  activateFacultyManager: (id: number, isActive: boolean) =>
    apiClient.patch(`${BASE}/faculty-managers/${id}/activate`, { isActive }),
  resetFacultyManagerPassword: (id: number) =>
    apiClient.post<{ message: string; temporaryPassword: string }>(`${BASE}/faculty-managers/${id}/reset-password`, {}),
  deleteFacultyManager: (id: number) => apiClient.delete(`${BASE}/faculty-managers/${id}`),

  // ── Status / Incidents ────────────────────────────────────────────────────
  getAdminIncidents: () => apiClient.get("/status/admin/incidents"),
  createIncident: (data: { title: string; severity?: string; status?: string; updates?: { message: string }[] }) =>
    apiClient.post("/status/admin/incidents", data),
  updateIncident: (id: number, data: { title?: string; severity?: string; status?: string; resolvedAt?: string | null; translations?: object }) =>
    apiClient.patch(`/status/admin/incidents/${id}`, data),
  deleteIncident: (id: number) => apiClient.delete(`/status/admin/incidents/${id}`),
  createIncidentUpdate: (incidentId: number, message: string) =>
    apiClient.post(`/status/admin/incidents/${incidentId}/updates`, { message }),
  updateIncidentUpdate: (id: number, data: { message?: string; translations?: object }) =>
    apiClient.patch(`/status/admin/updates/${id}`, data),
  deleteIncidentUpdate: (id: number) => apiClient.delete(`/status/admin/updates/${id}`),
};
