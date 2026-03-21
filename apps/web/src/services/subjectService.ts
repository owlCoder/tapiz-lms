import apiClient from "./apiClient";
import type { Subject } from "../models/Subject";
import type { StudentSubject } from "../models/StudentSubject";

export const subjectService = {
  getAll: () => apiClient.get<Subject[]>("/subjects"),
  getMy: () => apiClient.get<Subject[]>("/subjects/my"),
  getEnrolled: () => apiClient.get<Subject[]>("/subjects/enrolled"),
  getStudents: (subjectId: number) => apiClient.get<StudentSubject[]>(`/subjects/${subjectId}/students`),
  create: (name: string, code: string, absenceThreshold: number) =>
    apiClient.post<Subject>("/subjects", { name, code, absenceThreshold }),
  update: (id: number, data: Partial<{ name: string; code: string; absenceThreshold: number }>) =>
    apiClient.patch<Subject>(`/subjects/${id}`, data),
  deactivate: (id: number) => apiClient.delete(`/subjects/${id}`),
  enrollStudent: (subjectId: number, studentId: number) =>
    apiClient.post(`/subjects/${subjectId}/enroll`, { studentId }),
  unenrollStudent: (subjectId: number, studentId: number) =>
    apiClient.delete(`/subjects/${subjectId}/enroll/${studentId}`),
};
