import apiClient from "./apiClient";
import type { Student } from "../types";

export const studentService = {
  getAll: () => apiClient.get<Student[]>("/students"),
  getMe: () => apiClient.get<Student>("/students/me"),
};
