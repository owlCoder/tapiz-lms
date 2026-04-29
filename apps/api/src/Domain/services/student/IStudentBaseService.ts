import type { Result } from "../../../core/Result";
import type { PageQuery, PageResult } from "../../../core/pagination";
import type { Student } from "../../models/Student";

export interface IStudentBaseService {
  getAllStudents(): Promise<Result<Student[]>>;
  getAllStudentsPaged(query: PageQuery, search?: string, smer?: string, enrollmentYear?: number): Promise<Result<PageResult<Student>>>
  getProfile(studentId: number): Promise<Result<Student>>;
  updateStudent(id: number, data: Partial<Student>): Promise<Result<Student>>;
}
