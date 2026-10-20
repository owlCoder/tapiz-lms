import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import {
  MAX_STUDENT_APPROVAL_BATCH,
  type IStudentApprovalService,
  type StudentApprovalActor,
} from "../../../Domain/services/student/IStudentApprovalService";
import { MessageCode } from "../../../shared/errorCode";
import { ErrCode, Ok, type Result } from "../../../shared/result";

/** The one approval path for single and bulk approvals by assistants and faculty managers. */
export class StudentApprovalService implements IStudentApprovalService {
  constructor(
    private readonly studentRepo: IStudentBaseRepository,
    private readonly auditService: IAuditService,
  ) {}

  async approve(actor: StudentApprovalActor, studentIds: number[]) {
    const ids = [...new Set(studentIds)];
    if (ids.length === 0 || ids.length > MAX_STUDENT_APPROVAL_BATCH || ids.some((id) => !Number.isSafeInteger(id) || id <= 0)) {
      return ErrCode(MessageCode.VALIDATION_ERROR);
    }
    const outcome = await this.studentRepo.approvePending(ids, actor.facultyId, { id: actor.id, role: actor.role });
    if (!outcome.ok) return outcome;
    if (outcome.value.outOfScope.length > 0) return ErrCode(MessageCode.STUDENT_NOT_IN_FACULTY);
    // The approver is already stored on each student row in the same UPDATE; the audit log adds
    // the faculty-visible history entry.
    for (const id of outcome.value.approved) {
      await this.auditService.log({
        actorId: actor.id, actorRole: actor.role, facultyId: actor.facultyId,
        action: "student_approved", entityType: "student", entityId: id,
        ...(ids.length > 1 ? { meta: JSON.stringify({ batchSize: ids.length }) } : {}),
      });
    }
    const result: Result<{ approved: number[]; alreadyApproved: number[] }> = Ok({
      approved: outcome.value.approved,
      alreadyApproved: outcome.value.alreadyApproved,
    });
    return result;
  }
}
