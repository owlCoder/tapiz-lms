import { Result } from "../../../shared/result";

export interface IEnrollmentChecker {
  isStudentEnrolled(studentId: number, subjectId: number): Promise<Result<boolean>>;
}