// API calls for student CRUD operations.
import { Student } from "../models/students/Student";
import apiClient from "./apiClient";

export const studentService = {
  getAll: () => apiClient.get<Student[]>("/students"),
  getMe: () => apiClient.get<Student>("/students/me"),
  update: (id: number, data: Partial<Student>) => apiClient.put<Student>(`/students/${id}`, data),
};
