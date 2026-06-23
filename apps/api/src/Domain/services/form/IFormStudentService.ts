import { Result } from "../../../shared/result";
import { StudentFormDetailDto } from "../../dto/forms/StudentFormDetailDto";
import { StudentFormResponseDto } from "../../dto/forms/StudentFormResponseDto";
import { StudentFormSummaryDto } from "../../dto/forms/StudentFormSummaryDto";

export interface IFormStudentService {
  /** Open, subject-linked forms for a subject the student is enrolled in. */
  listOpenForSubject(subjectId: number, studentId: number): Promise<Result<StudentFormSummaryDto[]>>;
  /** Form to fill; enforces enrollment when the form is subject-linked. */
  getForFill(formId: number, studentId: number): Promise<Result<StudentFormDetailDto | null>>;
  /** The student's own previously-submitted response, or null. */
  getMyResponse(formId: number, studentId: number): Promise<Result<StudentFormResponseDto | null>>;
  /**
   * Submit an authenticated response. Validates open window, enrollment (when
   * subject-linked) and one-response-per-student. Returns the new response id.
   */
  submitAsStudent(
    formId: number,
    studentId: number,
    answers: Record<string, string | string[]>,
    ip: string | null,
  ): Promise<Result<{ id: number }>>;
}
