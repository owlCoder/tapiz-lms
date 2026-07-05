// API calls for student CRUD operations.
import type { AxiosResponse } from "axios";
import { Student } from "../../shared/models/Student";
import type { StudentFilterOptions } from "../../shared/types/studentFilterOptions";
import apiClient from "../../client/apiClient";
import { studentsApi } from "../../client/generatedApi";
import type { PageResult } from "../../types/pagination";
import { RegisterDto } from "../../models/auth/RegisterDto";
import type { StudentListSortDirEnum } from "../../generated/api/students-api";

export const studentService = {
  getAll: (page = 1, limit = 10, search?: string, smer?: string, enrollmentYear?: number, sortField?: string, sortDir?: "asc" | "desc") =>
    studentsApi.studentList(page, limit, search, smer, enrollmentYear, sortField, sortDir as StudentListSortDirEnum | undefined) as Promise<AxiosResponse<PageResult<Student>>>,
  getFilterOptions: () => studentsApi.studentFilterOptions() as Promise<AxiosResponse<StudentFilterOptions>>,
  getMe: () => studentsApi.studentMe() as Promise<AxiosResponse<Student>>,
  getPending: () => studentsApi.studentPending() as Promise<AxiosResponse<Student[]>>,
  approve: (id: number) => apiClient.patch(`/auth/approve-student/${id}`),
  update: (id: number, data: Partial<Student>) => studentsApi.studentUpdate(id, data) as Promise<AxiosResponse<Student>>,
  create: (data: RegisterDto) => apiClient.post<{ message: string }>("/auth/register", data),
  remove: (id: number) => studentsApi.studentDelete(id),
};
