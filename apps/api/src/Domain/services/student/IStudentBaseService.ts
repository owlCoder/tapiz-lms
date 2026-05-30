import type { Result } from "../../../shared/result";
import type { PageQuery, PageResult } from "../../../shared/pagination";
import type { Student } from "../../models/Student";

export interface IStudentBaseService {
  getAllStudents(): Promise<Result<Student[]>>;
  getAllStudentsPaged(query: PageQuery, search?: string, smer?: string, enrollmentYear?: number, sortField?: string, sortDir?: "asc" | "desc", facultyId?: number | null): Promise<Result<PageResult<Student>>>
  getPendingStudents(facultyId: number): Promise<Result<Student[]>>;
  getProfile(studentId: number): Promise<Result<Student>>;
  updateStudent(id: number, data: Partial<Student>): Promise<Result<Student>>;
}
