import type { Result } from "../../../shared/result";
import type { StudentApprovalOutcome, StudentApprover } from "../../repositories/student/IStudentBaseRepository";

export interface StudentApprovalActor extends StudentApprover {
  facultyId: number;
}

/** Most ids one approval request may carry (a faculty's enrollment-season backlog in one transaction). */
export const MAX_STUDENT_APPROVAL_BATCH = 500;

export interface IStudentApprovalService {
  /**
   * Approves exactly `studentIds` (pending students of the actor's faculty). All-or-nothing on
   * scope: one id outside the faculty fails the request with nothing changed. Idempotent: ids
   * that are already approved are reported, not rejected.
   */
  approve(actor: StudentApprovalActor, studentIds: number[]): Promise<Result<Omit<StudentApprovalOutcome, "outOfScope">>>;
}
