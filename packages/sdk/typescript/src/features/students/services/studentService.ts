// API calls for student CRUD operations.
import { Student } from "../../../shared/models/Student";
import type { StudentFilterOptions } from "../../../shared/types/studentFilterOptions";
import apiClient from "../../../services/apiClient";
import type { PageResult } from "../../../types/pagination";
import { RegisterDto } from "../../../models/auth/RegisterDto";

export const studentService = {
  getAll: (page = 1, limit = 10, search?: string, smer?: string, enrollmentYear?: number, sortField?: string, sortDir?: "asc" | "desc") => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (search) params.set("search", search);
    if (smer) params.set("smer", smer);
    if (enrollmentYear) params.set("enrollmentYear", String(enrollmentYear));
    if (sortField) params.set("sortField", sortField);
    if (sortDir) params.set("sortDir", sortDir);
    return apiClient.get<PageResult<Student>>(`/students?${params}`);
  },
  getFilterOptions: () => apiClient.get<StudentFilterOptions>("/students/filter-options"),
  getMe: () => apiClient.get<Student>("/students/me"),
  getPending: () => apiClient.get<Student[]>("/students/pending"),
  approve: (id: number) => apiClient.patch(`/auth/approve-student/${id}`),
  update: (id: number, data: Partial<Student>) => apiClient.put<Student>(`/students/${id}`, data),
  create: (data: RegisterDto) => apiClient.post<{ message: string }>("/auth/register", data),
};
