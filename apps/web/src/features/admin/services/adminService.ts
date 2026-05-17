import apiClient from "../../../services/apiClient";

const BASE = "/api/admin";

export const adminService = {
  // ── Institutions ──────────────────────────────────────────────────────────
  getUniversities: () => apiClient.get(`${BASE}/universities`),
  getUniversity: (id: number) => apiClient.get(`${BASE}/universities/${id}`),
  getFaculties: (universityId: number) => apiClient.get(`${BASE}/faculties?universityId=${universityId}`),

  // ── Assistants ────────────────────────────────────────────────────────────
  getAssistant: (id: number) => apiClient.get(`${BASE}/assistants/${id}`),
  updateAssistantPlan: (id: number, plan: string, planExpiresAt?: string | null) =>
    apiClient.patch(`${BASE}/assistants/${id}/plan`, { plan, planExpiresAt }),
  updateAssistantInstitution: (id: number, data: object) =>
    apiClient.patch(`${BASE}/assistants/${id}/institution`, data),
  activateAssistant: (id: number, isActive: boolean) =>
    apiClient.patch(`${BASE}/assistants/${id}/activate`, { isActive }),

  // ── Students ──────────────────────────────────────────────────────────────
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
  deleteFacultyManager: (id: number) => apiClient.delete(`${BASE}/faculty-managers/${id}`),
};
