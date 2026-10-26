import type { IAttendanceBaseRepository } from "../../../Domain/repositories/attendance/IAttendanceBaseRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { ISubjectAssistantBaseRepository } from "../../../Domain/repositories/subject_assistant/ISubjectAssistantBaseRepository";
import type { ISubjectEnrollmentRepository } from "../../../Domain/repositories/subject/ISubjectEnrollmentRepository";
import type { ScanQRDto } from "../../../Domain/dto/attendance/ScanQRDto";
import type { ScanResult } from "../../../Domain/dto/attendance/ScanResult";
import type { ScanStudentQRDto } from "../../../Domain/dto/attendance/ScanStudentQRDto";
import type { ScannedStudent, ScanStudentResult } from "../../../Domain/dto/attendance/ScanStudentResult";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { SessionType } from "../../../Domain/types";
import {
  atomicAssistantScan, atomicScan, flushForSession, hasPendingOrCommitted, pendingCountForSession
} from "../../../Infrastructure/cache/attendanceBuffer";
import {
  addEnrolledStudent, cacheAssistantAccess, enrollmentCacheExists, enrollmentSetKey, getSessionMetaCache, getSessionScanCache, matchesSessionQrToken, isAssistantAccessCached, isEnrolledCached, sessionScanKey, setSessionMetaCache, setSessionScanCache, warmEnrollmentCache
} from "../../../Infrastructure/cache/scanCache";
import type { Result } from "../../../shared/result";
import { ErrCode, Ok } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import {
  attendanceLockedToOtherAssistant, duplicateAttendance, expiredQr, invalidQr, notEnrolled, successScan, successStudentScan
} from "./attendanceShared";
import { verifyStudentQrToken } from "./studentQrToken";
import { scheduleWriteBehindFlush } from "../../../Infrastructure/cache/writeBehindFlush";
import { ATTENDANCE_FLUSH_DELAY_MS } from "../../../shared/config";
import { cacheKey } from "../../../shared/cacheKey";

/** In-flight enrollment-set loads, shared by concurrent scans on this instance. */
const enrollmentWarmups = new Map<number, Promise<boolean>>();

/**
 * Commits this session's buffered scans a couple of seconds after the burst instead of waiting for
 * a threshold or the hourly cron (see writeBehindFlush.ts). Small groups used to stay in Valkey
 * until the session was closed or the cron ran.
 */
function flushSoon(sessionId: number): void {
  scheduleWriteBehindFlush({
    label: "attendance-flush",
    claimKey: cacheKey("attendance", "flush", "due", sessionId),
    delayMs: ATTENDANCE_FLUSH_DELAY_MS,
    flush: () => flushForSession(sessionId),
    pending: () => pendingCountForSession(sessionId),
  });
}

export class AttendanceScanService {
  constructor(
    private readonly attendanceBaseRepo: IAttendanceBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
    private readonly sessionRepo: ISessionBaseRepository,
    private readonly studentRepo: IStudentBaseRepository,
    private readonly logger: ILogger,
    private readonly subjectAssistantRepo: ISubjectAssistantBaseRepository,
    private readonly subjectEnrollmentRepo: ISubjectEnrollmentRepository,
  ) {}

  /**
   * Runs the atomic scan for a session whose subject is already known.
   *
   * Returns the script's verdict, or `null` when the caller must fall back to the DB path —
   * either the session key was gone (`no_session`) or enrollment was refused before the script
   * could run, in which case `refusal` carries the response to return as-is.
   *
   * The enrollment warm-up is not an optimization. The Lua script reads SISMEMBER on the
   * enrollment set, so a missing key (TTL expiry, eviction, or a subject never warmed on this
   * instance) makes SISMEMBER return 0, which the script reports as `not_enrolled` — locking out
   * genuinely enrolled students. Warming first and telling the script whether the set is
   * authoritative is what prevents that. When warming fails the script cannot enforce enrollment
   * at all, so it is checked against the DB here rather than letting an unenrolled scan through.
   */
  private async tryAtomicScan(
    entry: { sessionId: number; studentId: number; tokenAtScan: string; recordedAt: string },
    token: string,
    nowSeconds: number,
    session: { subjectId: number; sessionType: SessionType; assistantId: number },
  ): Promise<{ result: string } | { refusal: Result<ScanResult> } | null> {
    const enrollmentReady = await this.ensureEnrollmentWarm(session.subjectId);
    if (!enrollmentReady) {
      const enrolled = await this.enrollmentChecker.isStudentEnrolled(entry.studentId, session.subjectId);
      if (!enrolled.ok) return { refusal: enrolled };
      if (!enrolled.value) return { refusal: notEnrolled() };
    }

    const result = await atomicScan({
      entry,
      token,
      sessionScanKey: sessionScanKey(entry.sessionId),
      enrollmentKey: enrollmentSetKey(session.subjectId),
      enrollmentKeyPopulated: enrollmentReady,
      nowSeconds,
      subjectId: session.subjectId,
      sessionType: session.sessionType,
      assistantId: session.assistantId,
    });

    return result === "no_session" ? null : { result };
  }

  async scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>> {
    if (!dto.sessionId || !dto.token) return invalidQr();

    const recordedAt = new Date().toISOString();
    const nowSeconds = Math.floor(Date.now() / 1000);
    const entry = { sessionId: dto.sessionId, studentId, tokenAtScan: dto.token, recordedAt };

    let cachedSession = await getSessionScanCache(dto.sessionId).catch(() => null);
    try {
      if (cachedSession) {
        const scanned = await this.tryAtomicScan(entry, dto.token, nowSeconds, cachedSession);
        if (scanned && "refusal" in scanned) return scanned.refusal;
        if (scanned && scanned.result !== "bad_token") {
          if (scanned.result === "ok") flushSoon(dto.sessionId);
          return this.handleAtomicResult(scanned.result, cachedSession.sessionNumber);
        }
        // A rotation/backfill can race this cache read. Recheck a mismatch against
        // the authoritative row instead of rejecting a current QR from a stale cache.
        cachedSession = null;
      }
    } catch (e) {
      this.logger.warn("[AttendanceBaseService.scan] Valkey unavailable, falling back to DB path", { sessionId: dto.sessionId, studentId, error: e });
    }

    let sessionNumber: number;
    let subjectId: number | undefined;
    let sessionType: SessionType | undefined;
    let assistantId: number | undefined;

    if (cachedSession) {
      if (!matchesSessionQrToken(cachedSession, dto.token, nowSeconds)) return invalidQr();
      if (nowSeconds > cachedSession.expiresAtUnix) return expiredQr();
      sessionNumber = cachedSession.sessionNumber;
      subjectId = cachedSession.subjectId;
      sessionType = cachedSession.sessionType;
      assistantId = cachedSession.assistantId;
    } else {
      const sessionResult = await this.sessionRepo.findById(dto.sessionId);
      if (!sessionResult.ok) return sessionResult;
      const session = sessionResult.value;
      if (!session) return ErrCode(MessageCode.SLOT_NOT_FOUND);
      if (session.qrToken !== dto.token) return invalidQr();
      if (session.isActive === false || new Date() > session.qrExpiresAt) return expiredQr();
      sessionNumber = session.sessionNumber;
      subjectId = session.subject?.id;
      sessionType = session.sessionType;
      assistantId = session.assistant?.id;
      if (subjectId !== undefined && assistantId !== undefined) {
        await setSessionScanCache(dto.sessionId, {
          token: session.qrToken,
          expiresAt: session.qrExpiresAt.toISOString(),
          subjectId,
          sessionNumber: session.sessionNumber,
          sessionType,
          assistantId,
        }).catch(() => {});
      }
    }

    if (subjectId !== undefined && assistantId !== undefined && sessionType !== undefined) {
      try {
        // Retry the atomic path now that the session is known: the first attempt was skipped or
        // hit `no_session` because the session key was not cached, which the DB read above fixed.
        const scanned = await this.tryAtomicScan(entry, dto.token, nowSeconds, { subjectId, sessionType, assistantId });
        if (scanned && "refusal" in scanned) return scanned.refusal;
        if (scanned) {
          if (scanned.result === "ok") flushSoon(dto.sessionId);
          return this.handleAtomicResult(scanned.result, sessionNumber);
        }
      } catch (e) {
        this.logger.warn("[AttendanceBaseService.scan] atomicScan retry failed, falling through to DB enrollment check", { sessionId: dto.sessionId, studentId, error: e });
      }

      const cachedEnrolled = await isEnrolledCached(studentId, subjectId);
      if (cachedEnrolled === null) {
        const enrolledResult = await this.enrollmentChecker.isStudentEnrolled(studentId, subjectId);
        if (!enrolledResult.ok) return enrolledResult;
        if (!enrolledResult.value) return notEnrolled();
        addEnrolledStudent(studentId, subjectId).catch(() => {});
      } else if (!cachedEnrolled) {
        return notEnrolled();
      }
    }

    let alreadyExists: boolean;
    try {
      alreadyExists = await hasPendingOrCommitted(dto.sessionId, studentId);
    } catch (e) {
      this.logger.warn("[AttendanceBaseService.scan] hasPendingOrCommitted failed, falling back to DB", { sessionId: dto.sessionId, studentId, error: e });
      const existingResult = await this.attendanceBaseRepo.findByStudentAndSession(studentId, dto.sessionId);
      if (!existingResult.ok) return existingResult;
      alreadyExists = !!existingResult.value;
    }
    if (alreadyExists) return duplicateAttendance();

    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;
    const sessionFallback = await this.sessionRepo.findById(dto.sessionId);
    if (!sessionFallback.ok) return sessionFallback;
    if (!sessionFallback.value) return ErrCode(MessageCode.SLOT_NOT_FOUND);

    const conflictResult = await this.attendanceBaseRepo.findConflictingAssistantAttendance(
      studentId, sessionFallback.value.subject.id, sessionFallback.value.sessionType, sessionFallback.value.assistant.id,
    );
    if (!conflictResult.ok) return conflictResult;
    if (conflictResult.value) return attendanceLockedToOtherAssistant();

    const saveResult = await this.attendanceBaseRepo.saveOrSkipDuplicate(studentResult.value, sessionFallback.value);
    if (!saveResult.ok) return saveResult;
    return successScan(sessionFallback.value.sessionNumber, saveResult.value.recordedAt);
  }

  /**
   * Assistant scans a student's personal "Moj QR" code to record that student's attendance.
   * Complements (does not replace) the student self-scan above: both flows share the same
   * Valkey pending buffer + dedup keys, so a student can never be recorded twice regardless
   * of which flow runs first, and the DB insert stays `ON CONFLICT DO NOTHING` on flush.
   */
  async scanStudent(assistantId: number, dto: ScanStudentQRDto): Promise<Result<ScanStudentResult>> {
    const verified = verifyStudentQrToken(dto.studentToken);
    if (!verified.ok) return verified.reason === "expired" ? expiredQr() : invalidQr();
    const student: ScannedStudent = {
      id: verified.claims.studentId,
      firstName: verified.claims.firstName,
      lastName: verified.claims.lastName,
    };

    const metaResult = await this.resolveSessionMeta(dto.sessionId);
    if (!metaResult.ok) return metaResult;
    const { subjectId, sessionNumber, sessionType, assistantId: sessionAssistantId } = metaResult.value;

    const accessResult = await this.ensureAssistantAccessCached(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;

    const recordedAt = new Date().toISOString();
    const entry = {
      sessionId: dto.sessionId,
      studentId: student.id,
      tokenAtScan: `assistant:${assistantId}`,
      recordedAt,
    };

    try {
      const enrollmentReady = await this.ensureEnrollmentWarm(subjectId);
      if (!enrollmentReady) {
        const enrolledResult = await this.enrollmentChecker.isStudentEnrolled(student.id, subjectId);
        if (!enrolledResult.ok) return enrolledResult;
        if (!enrolledResult.value) return notEnrolled();
      }
      const result = await atomicAssistantScan({
        entry,
        enrollmentKey: enrollmentSetKey(subjectId),
        enforceEnrollment: enrollmentReady,
        subjectId,
        sessionType,
        assistantId: sessionAssistantId,
      });
      if (result === "not_enrolled") return notEnrolled();
      if (result === "duplicate") return duplicateAttendance();
      if (result === "locked_to_other_assistant") return attendanceLockedToOtherAssistant();
      flushSoon(dto.sessionId);
      return successStudentScan(sessionNumber, new Date(), student);
    } catch (e) {
      this.logger.warn("[AttendanceScanService.scanStudent] Valkey unavailable, falling back to DB path", {
        sessionId: dto.sessionId,
        assistantId,
        studentId: student.id,
        error: e,
      });
    }

    // DB fallback — same shape as the self-scan fallback below.
    const enrolledResult = await this.enrollmentChecker.isStudentEnrolled(student.id, subjectId);
    if (!enrolledResult.ok) return enrolledResult;
    if (!enrolledResult.value) return notEnrolled();

    const existingResult = await this.attendanceBaseRepo.findByStudentAndSession(student.id, dto.sessionId);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) return duplicateAttendance();

    const studentResult = await this.studentRepo.findByIdFull(student.id);
    if (!studentResult.ok) return studentResult;
    const sessionResult = await this.sessionRepo.findById(dto.sessionId);
    if (!sessionResult.ok) return sessionResult;
    if (!sessionResult.value) return ErrCode(MessageCode.SLOT_NOT_FOUND);

    const conflictResult = await this.attendanceBaseRepo.findConflictingAssistantAttendance(
      student.id, sessionResult.value.subject.id, sessionResult.value.sessionType, sessionResult.value.assistant.id,
    );
    if (!conflictResult.ok) return conflictResult;
    if (conflictResult.value) return attendanceLockedToOtherAssistant();

    const saveResult = await this.attendanceBaseRepo.saveOrSkipDuplicate(studentResult.value, sessionResult.value);
    if (!saveResult.ok) return saveResult;
    return successStudentScan(sessionResult.value.sessionNumber, saveResult.value.recordedAt, student);
  }

  /**
   * subjectId/sessionNumber/sessionType/assistantId for a session, cheap on repeat scans: the
   * rolling-QR scan cache when the projector is live, otherwise a dedicated meta key warmed
   * from the DB once per session.
   */
  private async resolveSessionMeta(sessionId: number): Promise<Result<{ subjectId: number; sessionNumber: number; sessionType: SessionType; assistantId: number }>> {
    const cachedScan = await getSessionScanCache(sessionId).catch(() => null);
    if (cachedScan) {
      return Ok({
        subjectId: cachedScan.subjectId, sessionNumber: cachedScan.sessionNumber,
        sessionType: cachedScan.sessionType, assistantId: cachedScan.assistantId,
      });
    }

    const cachedMeta = await getSessionMetaCache(sessionId);
    if (cachedMeta) return Ok(cachedMeta);

    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session || session.subject?.id === undefined || session.assistant?.id === undefined) return ErrCode(MessageCode.SLOT_NOT_FOUND);

    const meta = { subjectId: session.subject.id, sessionNumber: session.sessionNumber, sessionType: session.sessionType, assistantId: session.assistant.id };
    setSessionMetaCache(sessionId, meta).catch(() => {});
    return Ok(meta);
  }

  private async ensureAssistantAccessCached(assistantId: number, subjectId: number): Promise<Result<void>> {
    if (await isAssistantAccessCached(assistantId, subjectId)) return Ok(undefined);
    const accessResult = await this.subjectAssistantRepo.hasAccess(assistantId, subjectId);
    if (!accessResult.ok) return accessResult;
    if (!accessResult.value) return ErrCode(MessageCode.SUBJECT_ACCESS_DENIED);
    cacheAssistantAccess(assistantId, subjectId).catch(() => {});
    return Ok(undefined);
  }

  /**
   * True when the enrollment set exists (warming it from the DB if needed) so the Lua script can
   * enforce it; false when warming failed and the caller must DB-check enrollment itself.
   * Throws only on Valkey errors — that triggers the caller's full DB fallback.
   */
  private async ensureEnrollmentWarm(subjectId: number): Promise<boolean> {
    if (await enrollmentCacheExists(subjectId)) return true;
    // A cold set during a lecture-hall burst would otherwise send every concurrent scan on this
    // instance to load the full enrollment list. One load per instance is enough; the rest wait.
    let warming = enrollmentWarmups.get(subjectId);
    if (!warming) {
      warming = this.loadEnrollment(subjectId).finally(() => enrollmentWarmups.delete(subjectId));
      enrollmentWarmups.set(subjectId, warming);
    }
    return warming;
  }

  private async loadEnrollment(subjectId: number): Promise<boolean> {
    const studentsResult = await this.subjectEnrollmentRepo.findSubjectStudents(subjectId);
    if (!studentsResult.ok) return false;
    await warmEnrollmentCache(subjectId, studentsResult.value.map((ss) => ss.student.id));
    return true;
  }

  private handleAtomicResult(result: string, sessionNumber: number): Result<ScanResult> {
    switch (result) {
      case "bad_token": return invalidQr();
      case "expired": return expiredQr();
      case "not_enrolled": return notEnrolled();
      case "duplicate": return duplicateAttendance();
      case "locked_to_other_assistant": return attendanceLockedToOtherAssistant();
      case "ok": return successScan(sessionNumber, new Date());
      default:
        return ErrCode(MessageCode.INTERNAL_ERROR);
    }
  }
}
