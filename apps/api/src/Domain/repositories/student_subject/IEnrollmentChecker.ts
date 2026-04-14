import { Result } from "../../../core/Result";

export interface IEnrollmentChecker {
  isStudentEnrolled(studentId: number, subjectId: number): Promise<Result<boolean>>;
}