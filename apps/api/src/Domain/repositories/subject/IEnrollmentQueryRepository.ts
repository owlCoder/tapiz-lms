import { Result } from "@shared/result";
import { EnrolledStudentRow } from "@Domain/dto/subject/EnrolledStudentRow";

export interface IEnrollmentQueryRepository {
  findEnrolledStudents(subjectId: number): Promise<Result<EnrolledStudentRow[]>>;
}