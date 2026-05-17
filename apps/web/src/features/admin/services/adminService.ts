import apiClient from "../../../services/apiClient";

const BASE = "/api/admin";
const INST = "/api/institutions";

export const adminService = {
  // ── Institutions ──────────────────────────────────────────────────────────
  getUniversities: () => apiClient.get(`${BASE}/universities`),
  getUniversity: (id: number) => apiClient.get(`${BASE}/universities/${id}`),
  createUniversity: (data: { name: string; shortName: string; city?: string | null }) =>
    apiClient.post(`${BASE}/universities`, data),
  updateUniversity: (id: number, data: { name?: string; shortName?: string; city?: string | null }) =>
    apiClient.patch(`${BASE}/universities/${id}`, data),
  deleteUniversity: (id: number) => apiClient.delete(`${BASE}/universities/${id}`),
  getFaculties: (universityId: number) => apiClient.get(`${BASE}/faculties?universityId=${universityId}`),

  // Departments & Chairs (via institutions admin routes)
  getDepartmentsByFaculty: (facId: number) => apiClient.get(`${INST}/admin/faculties/${facId}/departments`),
  createDepartment: (data: { facultyId: number; name: string; shortName?: string }) =>
    apiClient.post(`${INST}/admin/departments`, data),
  deleteDepartment: (id: number) => apiClient.delete(`${INST}/admin/departments/${id}`),
  getChairsByDepartment: (deptId: number) => apiClient.get(`${INST}/admin/departments/${deptId}/chairs`),
  createChair: (data: { departmentId: number; name: string; shortName?: string }) =>
    apiClient.post(`${INST}/admin/chairs`, data),
  deleteChair: (id: number) => apiClient.delete(`${INST}/admin/chairs/${id}`),

  // Faculty CRUD
  createFaculty: (data: object) => apiClient.post(`${INST}/admin/faculties`, data),
  deleteFaculty: (id: number) => apiClient.delete(`${INST}/admin/faculties/${id}`),
  setFacultyLicense: (id: number, data: object) => apiClient.patch(`${INST}/admin/faculties/${id}/license`, data),

  // ── Assistants ────────────────────────────────────────────────────────────
  getAssistants: (page = 1, limit = 25, search = "") =>
    apiClient.get(`${BASE}/assistants?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`),
  getAssistant: (id: number) => apiClient.get(`${BASE}/assistants/${id}`),
  updateAssistantPlan: (id: number, plan: string, planExpiresAt?: string | null) =>
    apiClient.patch(`${BASE}/assistants/${id}/plan`, { plan, planExpiresAt }),
  updateAssistantInstitution: (id: number, data: object) =>
    apiClient.patch(`${BASE}/assistants/${id}/institution`, data),
  activateAssistant: (id: number, isActive: boolean) =>
    apiClient.patch(`${BASE}/assistants/${id}/activate`, { isActive }),

  // ── Students ──────────────────────────────────────────────────────────────
  getStudents: (page = 1, limit = 25, search = "") =>
    apiClient.get(`${BASE}/students?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}`),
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
