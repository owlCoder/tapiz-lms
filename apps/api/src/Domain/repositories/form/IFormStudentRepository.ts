import { Result } from "../../../shared/result";
import { FormGate } from "../../dto/forms/FormGate";
import { StudentFormDetailDto } from "../../dto/forms/StudentFormDetailDto";
import { StudentFormResponseDto } from "../../dto/forms/StudentFormResponseDto";
import { StudentFormSummaryDto } from "../../dto/forms/StudentFormSummaryDto";

export interface IFormStudentRepository {
  /** Active, subject-linked forms within their open window, with this student's response state. */
  listOpenForSubject(subjectId: number, studentId: number): Promise<Result<StudentFormSummaryDto[]>>;
  /** The form (questions included) as a student fills it; null if not found. */
  findForFill(formId: number): Promise<Result<StudentFormDetailDto | null>>;
  /** This student's own response to a form, or null. */
  findMyResponse(formId: number, studentId: number): Promise<Result<StudentFormResponseDto | null>>;
  /**
   * Insert an authenticated response. Returns the new response id.
   * Caller guarantees the form is open and (when subject-linked) the student is enrolled.
   * Relies on the partial unique index to reject duplicates → ALREADY_RESPONDED.
   */
  insertStudentResponse(
    formId: number,
    studentId: number,
    answers: Record<string, string | string[]>,
    ip: string | null,
  ): Promise<Result<{ id: number }>>;
  /** Minimal form state used to validate the open window + subject linkage. */
  findFormGate(formId: number): Promise<Result<FormGate | null>>;
}
