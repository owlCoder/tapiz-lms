// API calls for subject management, enrollment, and assistant search.
import apiClient from "./apiClient";
import type { Subject } from "../models/subjects/Subject";
import { StudentSubject } from "../models/students/StudentSubject";

export interface SubjectAssistant {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  isOwner: boolean;
}

interface AssistantSearchResult {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
}

export const subjectService = {
  getAll: () => apiClient.get<Subject[]>("/subjects"),
  getMy: () => apiClient.get<Subject[]>("/subjects/my"),
  getEnrolled: () => apiClient.get<Subject[]>("/subjects/enrolled"),
  getInactive: () => apiClient.get<Subject[]>("/subjects/my/inactive"),
  getStudents: (subjectId: number) =>
    apiClient.get<StudentSubject[]>(`/subjects/${subjectId}/students`),
  create: (name: string, code: string, absenceThreshold: number) =>
    apiClient.post<Subject>("/subjects", { name, code, absenceThreshold }),
  update: (
    id: number,
    data: Partial<{ name: string; code: string; absenceThreshold: number }>,
  ) => apiClient.patch<Subject>(`/subjects/${id}`, data),
  deactivate: (id: number) => apiClient.delete(`/subjects/${id}`),
  activate: (id: number) => apiClient.patch<Subject>(`/subjects/${id}/activate`, {}),
  enrollStudent: (subjectId: number, studentId: number) =>
    apiClient.post(`/subjects/${subjectId}/enroll`, { studentId }),
  enrollStudentBulk: (subjectId: number, studentIds: number[]) =>
    apiClient.post<{ enrolled: number; failed: number; message: string }>(
      `/subjects/${subjectId}/enroll-bulk`,
      { studentIds },
    ),
  unenrollStudent: (subjectId: number, studentId: number) =>
    apiClient.delete(`/subjects/${subjectId}/enroll/${studentId}`),

  enroll: (subjectId: number, studentId: number) =>
    apiClient.post(`/subjects/${subjectId}/enroll`, { studentId }),
  unenroll: (subjectId: number, studentId: number) =>
    apiClient.delete(`/subjects/${subjectId}/enroll/${studentId}`),
  getAssistants: (subjectId: number) =>
    apiClient.get<SubjectAssistant[]>(`/subjects/${subjectId}/assistants`),
  addAssistant: (subjectId: number, assistantId: number) =>
    apiClient.post(`/subjects/${subjectId}/assistants`, { assistantId }),
  removeAssistant: (subjectId: number, assistantId: number) =>
    apiClient.delete(`/subjects/${subjectId}/assistants/${assistantId}`),

  
  searchAssistantByEmail: async (
    email: string,
  ): Promise<AssistantSearchResult | null> => {
    const res = await apiClient.get<AssistantSearchResult[]>("/assistants");
    return res.data.find((a) => a.email.toLowerCase() === email.toLowerCase()) ?? null;
  },
};
