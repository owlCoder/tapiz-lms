import type { Result } from "../../core/Result";
import type { Student } from "../../entities/Student";

export interface IStudentService {
  getAllStudents(): Promise<Result<Student[]>>;
  getProfile(studentId: number): Promise<Result<Student>>;
}
