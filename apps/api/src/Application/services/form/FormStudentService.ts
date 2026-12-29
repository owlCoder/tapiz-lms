import { Result, Ok, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { FormGate } from "../../../Domain/dto/forms/FormGate";
import { StudentFormDetailDto } from "../../../Domain/dto/forms/StudentFormDetailDto";
import { StudentFormResponseDto } from "../../../Domain/dto/forms/StudentFormResponseDto";
import { StudentFormSummaryDto } from "../../../Domain/dto/forms/StudentFormSummaryDto";
import { formWindowError } from "../../../Domain/utils/formWindow";
import { hasMissingRequiredAnswer } from "../../../Domain/utils/formConditions";
import { IFormStudentService } from "../../../Domain/services/form/IFormStudentService";
import { IFormStudentRepository } from "../../../Domain/repositories/form/IFormStudentRepository";
import { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";

export class FormStudentService implements IFormStudentService {
  constructor(
    private readonly repo: IFormStudentRepository,
    private readonly enrollment: ISubjectEnrollmentRepository,
  ) {}

  async listOpenForSubject(subjectId: number, studentId: number): Promise<Result<StudentFormSummaryDto[]>> {
    const enrolled = await this.enrollment.findEnrollment(studentId, subjectId);
    if (!enrolled.ok) return enrolled;
    if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);
    return this.repo.listOpenForSubject(subjectId, studentId);
  }

  async getForFill(formId: number, studentId: number): Promise<Result<StudentFormDetailDto | null>> {
    const guard = await this.guardFormAccess(formId, studentId);
    if (!guard.ok) return guard;
    if (guard.value == null) return Ok(null);
    return this.repo.findForFill(formId);
  }

  getMyResponse(formId: number, studentId: number): Promise<Result<StudentFormResponseDto | null>> {
    return this.repo.findMyResponse(formId, studentId);
  }

  async submitAsStudent(
    formId: number,
    studentId: number,
    answers: Record<string, string | string[]>,
    ip: string | null,
  ): Promise<Result<{ id: number }>> {
    const guard = await this.guardFormAccess(formId, studentId);
    if (!guard.ok) return guard;
    if (guard.value == null) return ErrCode(MessageCode.FORM_NOT_AVAILABLE);

    const detail = await this.repo.findForFill(formId);
    if (!detail.ok) return detail;
    if (detail.value && hasMissingRequiredAnswer(detail.value.questions, answers)) {
      return ErrCode(MessageCode.FORM_REQUIRED_QUESTION_MISSING);
    }

    return this.repo.insertStudentResponse(formId, studentId, answers, ip);
  }

  /**
   * Resolve the form gate and enforce access: open window (canonical
   * `formWindowError` rule) plus enrollment when the form is subject-linked.
   * Returns the gate on success, `Ok(null)` when the form does not exist (callers
   * decide how to surface that), or the specific access error.
   */
  private async guardFormAccess(formId: number, studentId: number): Promise<Result<FormGate | null>> {
    const gate = await this.repo.findFormGate(formId);
    if (!gate.ok) return gate;
    if (!gate.value) return Ok(null);

    const windowError = formWindowError(gate.value);
    if (windowError) return ErrCode(windowError);

    if (gate.value.subjectId != null) {
      const enrolled = await this.enrollment.findEnrollment(studentId, gate.value.subjectId);
      if (!enrolled.ok) return enrolled;
      if (!enrolled.value) return ErrCode(MessageCode.NOT_ENROLLED);
    }

    return Ok(gate.value);
  }
}
