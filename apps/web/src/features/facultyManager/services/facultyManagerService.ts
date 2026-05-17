import apiClient from "../../../services/apiClient";

const BASE = "/api/faculty-manager";

export const facultyManagerService = {
  getProfile: () => apiClient.get(`${BASE}/me`),

  // Departments
  getDepartments: () => apiClient.get(`${BASE}/departments`),
  createDepartment: (data: { name: string; shortName?: string }) => apiClient.post(`${BASE}/departments`, data),
  updateDepartment: (id: number, data: object) => apiClient.patch(`${BASE}/departments/${id}`, data),
  deleteDepartment: (id: number) => apiClient.delete(`${BASE}/departments/${id}`),

  // Chairs
  getChairs: (deptId: number) => apiClient.get(`${BASE}/departments/${deptId}/chairs`),
  createChair: (data: { departmentId: number; name: string; shortName?: string }) => apiClient.post(`${BASE}/chairs`, data),
  updateChair: (id: number, data: object) => apiClient.patch(`${BASE}/chairs/${id}`, data),
  deleteChair: (id: number) => apiClient.delete(`${BASE}/chairs/${id}`),

  // Assistants
  getAssistants: () => apiClient.get(`${BASE}/assistants`),
  getAssistant: (id: number) => apiClient.get(`${BASE}/assistants/${id}`),
  createAssistant: (data: object) => apiClient.post(`${BASE}/assistants`, data),
  updateAssistant: (id: number, data: object) => apiClient.patch(`${BASE}/assistants/${id}`, data),
  activateAssistant: (id: number, isActive: boolean) => apiClient.patch(`${BASE}/assistants/${id}/activate`, { isActive }),

  // Students
  getStudents: () => apiClient.get(`${BASE}/students`),
  getStudent: (id: number) => apiClient.get(`${BASE}/students/${id}`),
  activateStudent: (id: number, isActive: boolean) => apiClient.patch(`${BASE}/students/${id}/activate`, { isActive }),
};
