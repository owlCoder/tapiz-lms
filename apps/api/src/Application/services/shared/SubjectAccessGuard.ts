import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type { UserRole } from "../../../Domain/types";
import { Ok, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

/** The signed-in account asking for a subject's content. Always built from the access token. */
export interface SubjectCaller {
  id: number;
  role: UserRole;
}

/**
 * A subject id (or the id of anything inside a subject) arrives from the client and ids are
 * sequential, so it is a request, not a permission. A student must be enrolled and an assistant
 * must teach the subject. Faculty managers and super admins administer institutions rather than
 * single subjects and keep their existing reach.
 */
export class SubjectAccessGuard {
  constructor(
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
  ) {}

  async ensure(subjectId: number, caller: SubjectCaller): Promise<Result<void>> {
    if (caller.role === "super_admin" || caller.role === "faculty_manager") return Ok(undefined);

    if (caller.role === "student") {
      const enrolled = await this.enrollmentChecker.isStudentEnrolled(caller.id, subjectId);
      if (!enrolled.ok) return enrolled;
      return enrolled.value ? Ok(undefined) : ErrCode(MessageCode.NOT_ENROLLED);
    }

    const access = await this.subjectAssistantRepo.hasAccess(caller.id, subjectId);
    if (!access.ok) return access;
    return access.value ? Ok(undefined) : ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
  }
}
