// API calls for student CRUD operations.
import { Student } from "../models/students/Student";
import apiClient from "./apiClient";
import type { PageResult } from "../types/pagination";
import { RegisterDto } from "../models/auth/RegisterDto";

export const studentService = {
  getAll: (page = 1, limit = 50) =>
    apiClient.get<PageResult<Student>>(`/students?page=${page}&limit=${limit}`),
  getMe: () => apiClient.get<Student>("/students/me"),
  update: (id: number, data: Partial<Student>) => apiClient.put<Student>(`/students/${id}`, data),
  create: (data: RegisterDto) => apiClient.post<{ message: string }>("/auth/register", data),
};
