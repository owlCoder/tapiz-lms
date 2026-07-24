import apiClient from "../../client/apiClient";

export interface StudyProgram {
  id: number;
  facultyId: number;
  name: string;
  shortName: string;
  fullName: string | null;
  englishName: string | null;
  isActive: boolean | null;
}

/** FM-scoped subject listing row, used for department assignment (see `getDepartmentSubjects`). */
export interface FMDepartmentSubject {
  id: number;
  name: string;
  code: string;
  isActive: boolean;
  departmentId: number | null;
  assistant_id: number;
  /** Weekly teaching-load fond ("fond časova", e.g. { lecture: 2, exercise_auditory: 2 }). */
  weeklyHours: Record<string, number>;
  studyProgramId: number | null;
}

const BASE = "/faculty-manager";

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
  assignAssistantToChair: (chairId: number, assistantId: number, departmentId: number) =>
    apiClient.post(`${BASE}/chairs/${chairId}/assign-assistant`, { assistantId, departmentId }),
  unassignAssistantFromChair: (chairId: number, assistantId: number) =>
    apiClient.post(`${BASE}/chairs/${chairId}/unassign-assistant`, { assistantId }),

  // Subjects (department assignment only — subject CRUD stays assistant-owned)
  getDepartmentSubjects: (studyProgramId?: number) =>
    apiClient.get<FMDepartmentSubject[]>(`${BASE}/subjects`, { params: studyProgramId != null ? { studyProgramId } : undefined }),
  assignSubjectDepartment: (subjectId: number, departmentId: number | null) =>
    apiClient.patch(`${BASE}/subjects/${subjectId}/department`, { departmentId }),

  // Assistants
  getAssistants: () => apiClient.get(`${BASE}/assistants`),
  getAssistant: (id: number) => apiClient.get(`${BASE}/assistants/${id}`),
  getAssistantSubjects: (id: number) => apiClient.get(`${BASE}/assistants/${id}/subjects`),
  createAssistant: (data: object) => apiClient.post(`${BASE}/assistants`, data),
  updateAssistant: (id: number, data: object) => apiClient.patch(`${BASE}/assistants/${id}`, data),
  activateAssistant: (id: number, isActive: boolean) => apiClient.patch(`${BASE}/assistants/${id}/activate`, { isActive }),

  // Students
  getStudents: () => apiClient.get(`${BASE}/students`),
  getPendingStudents: () => apiClient.get(`${BASE}/students/pending`),
  getStudent: (id: number) => apiClient.get(`${BASE}/students/${id}`),
  activateStudent: (id: number, isActive: boolean) => apiClient.patch(`${BASE}/students/${id}/activate`, { isActive }),
  approveStudent: (id: number) => apiClient.patch(`/auth/approve-student/${id}`),
  deleteStudent: (id: number) => apiClient.delete(`/students/${id}`),

  // Study programs
  getStudyPrograms: () => apiClient.get<StudyProgram[]>(`${BASE}/study-programs`),
  createStudyProgram: (data: { name: string; shortName: string; fullName?: string; englishName?: string }) =>
    apiClient.post<StudyProgram>(`${BASE}/study-programs`, data),
  updateStudyProgram: (
    id: number,
    data: { name?: string; shortName?: string; fullName?: string | null; englishName?: string | null },
  ) => apiClient.patch<StudyProgram>(`${BASE}/study-programs/${id}`, data),
  setStudyProgramActive: (id: number, isActive: boolean) =>
    apiClient.patch<StudyProgram>(`${BASE}/study-programs/${id}/activate`, { isActive }),
};
