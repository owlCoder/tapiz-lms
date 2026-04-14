import { Result } from "../../../core/Result";
import { EnrolledStudentRow } from "../../dto/subject/EnrolledStudentRow";

export interface IEnrollmentQueryRepository {
  findEnrolledStudents(subjectId: number): Promise<Result<EnrolledStudentRow[]>>;
}