import type { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import type { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import type { Session } from "../../../Domain/models/Session";
import type { Subject } from "../../../Domain/models/Subject";
import { SessionType } from "../../../Domain/types";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { Err, Ok, type Result, ErrCode } from "../../../shared/result";
import { VALID_SESSION_TYPES } from "./sessionShared";

export class SessionAccessService {
  constructor(
    private readonly sessionRepo: ISessionBaseRepository,
    private readonly subjectBaseRepo: ISubjectBaseRepository,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly subjectEnrollmentRepo: ISubjectEnrollmentRepository,
  ) {}

  validateGenerateInput(sessionNumber: number, sessionType: SessionType): Result<void> {
    if (isNaN(sessionNumber) || sessionNumber < 1) {
      return Err("Unesite validan broj termina", StatusByCode[ErrorCode.VALIDATION]);
    }
    if (!VALID_SESSION_TYPES.includes(sessionType)) {
      return Err("Neispravan tip termina", StatusByCode[ErrorCode.VALIDATION]);
    }
    return Ok(undefined);
  }

  async ensureAssistantSubjectAccess(assistantId: number, subjectId: number): Promise<Result<Subject>> {
    const [subjectResult, accessResult] = await Promise.all([
      this.subjectBaseRepo.findById(subjectId),
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
    ]);
    if (!subjectResult.ok) return subjectResult;
    if (!subjectResult.value) return ErrCode(MessageCode.SUBJECT_NOT_FOUND);
    if (!accessResult.ok || !accessResult.value) {
      return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    }
    return Ok(subjectResult.value);
  }

  async ensureAssistantSessionAccess(assistantId: number, sessionId: number): Promise<Result<Session>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return ErrCode(MessageCode.SLOT_NOT_FOUND);

    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, session.subject.id);
    if (!accessResult.ok || !accessResult.value) {
      return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    }

    return Ok(session);
  }

  async ensureStudentSubjectAccess(studentId: number, subjectId: number): Promise<Result<void>> {
    const enrolledResult = await this.subjectEnrollmentRepo.findEnrollment(studentId, subjectId);
    if (!enrolledResult.ok) return enrolledResult;
    if (!enrolledResult.value) return Err("Niste upisani na ovaj predmet", StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok(undefined);
  }
}
