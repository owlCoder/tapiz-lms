import { IAttendanceBaseService } from "../../../Domain/services/attendance/IAttendanceCoreService";
import { IAttendanceBaseRepository } from "../../../Domain/repositories/attendance/IAttendanceBaseRepository";
import { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import { ScanQRDto } from "../../../Domain/dto/attendance/ScanQRDto";
import { ScanResult } from "../../../Domain/dto/attendance/ScanResult";
import { Attendance } from "../../../Domain/models/Attendance";
import { Result, Err, Ok } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { atomicScan, hasPendingOrCommitted, pendingCountForSession, flushForSession, FLUSH_THRESHOLD } from "../../../Infrastructure/cache/attendanceBuffer";
import { PageQuery, PageResult } from "../../../shared/pagination";
import {
  sessionScanKey,
  enrollmentSetKey,
  getSessionScanCache,
  isEnrolledCached,
  setSessionScanCache,
  addEnrolledStudent,
} from "../../../Infrastructure/cache/scanCache";
import type { ILogger } from "../../../Domain/ports/ILogger";

export class AttendanceBaseService implements IAttendanceBaseService {
  constructor(
    private attendanceBaseRepo: IAttendanceBaseRepository,
    private enrollmentChecker: IEnrollmentChecker,
    private sessionRepo: ISessionBaseRepository,
    private studentRepo: IStudentBaseRepository,
    private readonly logger: ILogger,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
  ) {}

  async scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>> {
    if (!dto.sessionId || !dto.token)
      return Err("Neispravan QR kod", StatusByCode[ErrorCode.VALIDATION]);

    const recordedAt = new Date().toISOString();
    const nowSeconds = Math.floor(Date.now() / 1000);
    const entry = { sessionId: dto.sessionId, studentId, tokenAtScan: dto.token, recordedAt };

    // --- Happy path: two Valkey round-trips total (GET session cache, then Lua).
    //     The GET gives us subjectId so Lua can check enrollment atomically.
    //     Both calls hit the same single-node Valkey — ~0.5ms each at 500 concurrent. ---
    //     Hoisted so the cold path below can re-use it without a second Valkey call.
    let cachedSession = await getSessionScanCache(dto.sessionId).catch(() => null);
    try {
      if (cachedSession) {
        const result = await atomicScan({
          entry,
          token: dto.token,
          sessionScanKey: sessionScanKey(dto.sessionId),
          enrollmentKey: enrollmentSetKey(cachedSession.subjectId),
          enrollmentKeyPopulated: true,
          nowSeconds,
        });
        if (result !== "no_session") {
          if (result === "ok") {
            pendingCountForSession(dto.sessionId)
              .then(count => { if (count >= FLUSH_THRESHOLD) flushForSession(dto.sessionId).catch(() => {}); })
              .catch(() => {});
          }
          return this._handleAtomicResult(result, cachedSession.sessionNumber);
        }
        // session key expired between GET and Lua eval (very rare) — fall through
        cachedSession = null;
      }
    } catch (e) {
      this.logger.warn("[AttendanceBaseService.scan] Valkey unavailable, falling back to DB path", { sessionId: dto.sessionId, studentId, error: e });
    }

    // --- Cold path: session cache miss or Valkey down.
    //     Happens only on first scan after server restart or Valkey eviction. ---
    //     Re-use cachedSession from the happy-path GET above — no second Valkey call needed.
    let sessionNumber: number;
    let subjectId: number | undefined;

    if (cachedSession) {
      if (cachedSession.token !== dto.token)
        return Err("Neispravan QR kod", StatusByCode[ErrorCode.VALIDATION]);
      if (nowSeconds > cachedSession.expiresAtUnix)
        return Err("QR kod je istekao. Zamolite asistenta da generiše novi.", StatusByCode[ErrorCode.GONE]);
      sessionNumber = cachedSession.sessionNumber;
      subjectId = cachedSession.subjectId;
    } else {
      const sessionResult = await this.sessionRepo.findById(dto.sessionId);
      if (!sessionResult.ok) return sessionResult;
      const session = sessionResult.value;
      if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      if (session.qrToken !== dto.token) return Err("Neispravan QR kod", StatusByCode[ErrorCode.VALIDATION]);
      if (new Date() > session.qrExpiresAt) return Err("QR kod je istekao. Zamolite asistenta da generiše novi.", StatusByCode[ErrorCode.GONE]);
      sessionNumber = session.sessionNumber;
      subjectId = session.subject?.id;
      if (subjectId !== undefined) {
        setSessionScanCache(dto.sessionId, {
          token: session.qrToken,
          expiresAt: session.qrExpiresAt.toISOString(),
          subjectId,
          sessionNumber: session.sessionNumber,
        }).catch(() => {});
      }
    }

    if (subjectId !== undefined) {
      // Try atomicScan again — session key may now be populated by a parallel request.
      try {
        const result = await atomicScan({
          entry,
          token: dto.token,
          sessionScanKey: sessionScanKey(dto.sessionId),
          enrollmentKey: enrollmentSetKey(subjectId),
          enrollmentKeyPopulated: true,
          nowSeconds,
        });
        if (result !== "no_session") {
          return this._handleAtomicResult(result, sessionNumber);
        }
      } catch (e) {
        this.logger.warn("[AttendanceBaseService.scan] atomicScan retry failed, falling through to DB enrollment check", { sessionId: dto.sessionId, studentId, error: e });
      }

      // Enrollment check via DB only when enrollment cache is also cold.
      const cachedEnrolled = await isEnrolledCached(studentId, subjectId);
      if (cachedEnrolled === null) {
        const enrolledResult = await this.enrollmentChecker.isStudentEnrolled(studentId, subjectId);
        if (!enrolledResult.ok) return enrolledResult;
        if (!enrolledResult.value) return Err("Niste upisani na ovaj predmet.", StatusByCode[ErrorCode.FORBIDDEN]);
        addEnrolledStudent(studentId, subjectId).catch(() => {});
      } else if (!cachedEnrolled) {
        return Err("Niste upisani na ovaj predmet.", StatusByCode[ErrorCode.FORBIDDEN]);
      }
    }

    // --- Full DB fallback: Valkey completely unavailable ---
    let alreadyExists: boolean;
    try {
      alreadyExists = await hasPendingOrCommitted(dto.sessionId, studentId);
    } catch (e) {
      this.logger.warn("[AttendanceBaseService.scan] hasPendingOrCommitted failed, falling back to DB", { sessionId: dto.sessionId, studentId, error: e });
      const existingResult = await this.attendanceBaseRepo.findByStudentAndSession(studentId, dto.sessionId);
      if (!existingResult.ok) return existingResult;
      alreadyExists = !!existingResult.value;
    }
    if (alreadyExists) return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);

    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;
    const sessionFallback = await this.sessionRepo.findById(dto.sessionId);
    if (!sessionFallback.ok) return sessionFallback;
    if (!sessionFallback.value) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    const saveResult = await this.attendanceBaseRepo.save(studentResult.value, sessionFallback.value);
    if (!saveResult.ok) return saveResult;
    return Ok({
      message: "Prisustvo je uspešno evidentirano!",
      sessionNumber: sessionFallback.value.sessionNumber,
      recordedAt: saveResult.value.recordedAt,
    });
  }

  private _handleAtomicResult(
    result: string,
    sessionNumber: number,
  ): Result<ScanResult> {
    switch (result) {
      case "bad_token":   return Err("Neispravan QR kod", StatusByCode[ErrorCode.VALIDATION]);
      case "expired":     return Err("QR kod je istekao. Zamolite asistenta da generiše novi.", StatusByCode[ErrorCode.GONE]);
      case "not_enrolled":return Err("Niste upisani na ovaj predmet.", StatusByCode[ErrorCode.FORBIDDEN]);
      case "duplicate":   return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);
      case "ok":
        return Ok({
          message: "Prisustvo je uspešno evidentirano!",
          sessionNumber,
          recordedAt: new Date(),
        });
      default:
        return Err("Greška pri evidentiranju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>> {
    const [attendancesResult, countResult] = await Promise.all([
      this.attendanceBaseRepo.findByStudentAndSubject(studentId, subjectId),
      this.sessionRepo.countBySubject(subjectId),
    ]);
    if (!attendancesResult.ok) return attendancesResult;
    if (!countResult.ok) return countResult;
    return Ok({ attendances: attendancesResult.value, totalSessions: countResult.value });
  }

  async getAllBySubjectPaged(subjectId: number, assistantId: number, query: PageQuery): Promise<Result<PageResult<Attendance>>> {
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    const result = await this.attendanceBaseRepo.findAllBySubjectPaged(subjectId, query.page, query.limit);
    if (!result.ok) return result;
    const { rows, total } = result.value;
    return Ok({
      data: rows,
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    });
  }

  async manualAdd(subjectId: number, studentId: number, sessionId: number, assistantId: number): Promise<Result<Attendance>> {
    const [accessResult, sessionResult, studentResult] = await Promise.all([
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
      this.sessionRepo.findById(sessionId),
      this.studentRepo.findByIdFull(studentId),
    ]);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (session.subject?.id !== subjectId) return Err("Termin ne pripada ovom predmetu", StatusByCode[ErrorCode.VALIDATION]);
    if (!studentResult.ok) return studentResult;
    return this.attendanceBaseRepo.saveOrSkipDuplicate(studentResult.value, session);
  }

  async manualBulkAdd(subjectId: number, studentIds: number[], sessionId: number, assistantId: number): Promise<Result<{ added: number[]; duplicates: number[]; invalidStudents: number[] }>> {
    const [accessResult, sessionResult] = await Promise.all([
      this.subjectAssistantRepo.hasAccess(assistantId, subjectId),
      this.sessionRepo.findById(sessionId),
    ]);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (session.subject?.id !== subjectId) return Err("Termin ne pripada ovom predmetu", StatusByCode[ErrorCode.VALIDATION]);
    const result = await this.attendanceBaseRepo.saveBulk(studentIds, sessionId);
    if (!result.ok) return result;
    return Ok({ ...result.value, invalidStudents: [] });
  }

  async manualDelete(attendanceId: number, subjectId: number, assistantId: number): Promise<Result<void>> {
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return Err("Nemate pristup ovom predmetu", StatusByCode[ErrorCode.FORBIDDEN]);
    const attendanceResult = await this.attendanceBaseRepo.findById(attendanceId);
    if (!attendanceResult.ok) return attendanceResult;
    const attendance = attendanceResult.value;
    if (!attendance) return Err("Prisustvo nije pronađeno", StatusByCode[ErrorCode.NOT_FOUND]);
    if (attendance.session.subject?.id !== subjectId) return Err("Nemate pristup ovom prisustvu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.attendanceBaseRepo.deleteById(attendanceId);
  }

  async getBySession(sessionId: number, assistantId: number): Promise<Result<Attendance[]>> {
    return this.attendanceBaseRepo.findBySession(sessionId, assistantId);
  }

}
