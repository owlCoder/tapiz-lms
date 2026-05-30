import { Result } from "../../../shared/result";
import { EnrolledStudentRow } from "../../dto/subject/EnrolledStudentRow";

export interface IEnrollmentQueryRepository {
  findEnrolledStudents(subjectId: number): Promise<Result<EnrolledStudentRow[]>>;
}