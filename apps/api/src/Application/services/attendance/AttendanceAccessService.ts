import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import type { IAttendanceBaseRepository } from "../../../Domain/repositories/attendance/IAttendanceBaseRepository";
import type { Attendance } from "../../../Domain/models/Attendance";
import type { Session } from "../../../Domain/models/Session";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Err, Ok, type Result } from "../../../shared/result";

export class AttendanceAccessService {
  constructor(
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly sessionRepo: ISessionBaseRepository,
    private readonly attendanceBaseRepo: IAttendanceBaseRepository,
  ) {}

  async ensureAssistantSubjectAccess(assistantId: number, subjectId: number): Promise<Result<void>> {
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    return Ok(undefined);
  }

  async ensureSessionBelongsToSubject(sessionId: number, subjectId: number): Promise<Result<Session>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (session.subject?.id !== subjectId) {
      return Err("Termin ne pripada ovom predmetu", StatusByCode[ErrorCode.VALIDATION]);
    }
    return Ok(session);
  }

  async ensureAttendanceBelongsToSubject(attendanceId: number, subjectId: number): Promise<Result<Attendance>> {
    const attendanceResult = await this.attendanceBaseRepo.findById(attendanceId);
    if (!attendanceResult.ok) return attendanceResult;
    const attendance = attendanceResult.value;
    if (!attendance) return Err("Prisustvo nije pronađeno", StatusByCode[ErrorCode.NOT_FOUND]);
    if (attendance.session.subject?.id !== subjectId) {
      return Err("Nemate pristup ovom prisustvu", StatusByCode[ErrorCode.FORBIDDEN]);
    }
    return Ok(attendance);
  }
}
