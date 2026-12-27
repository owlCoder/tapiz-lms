// API calls for student CRUD operations.
import type { AxiosResponse } from "axios";
import { Student } from "../../shared/models/Student";
import type { StudentFilterOptions } from "../../shared/types/studentFilterOptions";
import apiClient from "../../client/apiClient";
import { studentsApi } from "../../client/studentsApi";
import type { PageResult } from "../../types/pagination";
import { RegisterDto } from "../../models/auth/RegisterDto";
import type { StudentListSortDirEnum } from "../../generated/api/students-api";

export const studentService = {
  getAll: (page = 1, limit = 10, search?: string, smer?: string, enrollmentYear?: number, sortField?: string, sortDir?: "asc" | "desc") =>
    studentsApi.studentList(page, limit, search, smer, enrollmentYear, sortField, sortDir as StudentListSortDirEnum | undefined) as Promise<AxiosResponse<PageResult<Student>>>,
  getFilterOptions: () => studentsApi.studentFilterOptions() as Promise<AxiosResponse<StudentFilterOptions>>,
  /** The student's certificate, built by the server from stored records. */
  getTranscriptPdf: () => apiClient.get<Blob>("/students/me/transcript.pdf", { responseType: "blob" }),
  getMe: () => studentsApi.studentMe() as Promise<AxiosResponse<Student>>,
  getPending: () => studentsApi.studentPending() as Promise<AxiosResponse<Student[]>>,
  approve: (id: number) => apiClient.patch(`/auth/approve-student/${id}`),
  /** Approves exactly these pending students of the caller's faculty (max 500); nothing changes if one is out of scope. */
  approveMany: (studentIds: number[]) =>
    apiClient.post<{ message: string; approved: number[]; alreadyApproved: number[] }>("/auth/approve-students", { studentIds }),
  update: (id: number, data: Partial<Student>) => studentsApi.studentUpdate(id, data) as Promise<AxiosResponse<Student>>,
  create: (data: RegisterDto) => apiClient.post<{ message: string }>("/auth/register", data),
  remove: (id: number) => studentsApi.studentDelete(id),
};
