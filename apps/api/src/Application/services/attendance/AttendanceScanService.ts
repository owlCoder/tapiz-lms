import type { IAttendanceBaseRepository } from "../../../Domain/repositories/attendance/IAttendanceBaseRepository";
import type { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import type { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import type { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import type { ScanQRDto } from "../../../Domain/dto/attendance/ScanQRDto";
import type { ScanResult } from "../../../Domain/dto/attendance/ScanResult";
import type { ILogger } from "../../../Domain/ports/ILogger";
import {
  atomicScan,
  FLUSH_THRESHOLD,
  flushForSession,
  hasPendingOrCommitted,
  pendingCountForSession,
} from "../../../Infrastructure/cache/attendanceBuffer";
import {
  addEnrolledStudent,
  enrollmentSetKey,
  getSessionScanCache,
  isEnrolledCached,
  sessionScanKey,
  setSessionScanCache,
} from "../../../Infrastructure/cache/scanCache";
import type { Result } from "../../../shared/result";
import { Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import {
  duplicateAttendance,
  expiredQr,
  invalidQr,
  notEnrolled,
  successScan,
} from "./attendanceShared";

export class AttendanceScanService {
  constructor(
    private readonly attendanceBaseRepo: IAttendanceBaseRepository,
    private readonly enrollmentChecker: IEnrollmentChecker,
    private readonly sessionRepo: ISessionBaseRepository,
    private readonly studentRepo: IStudentBaseRepository,
    private readonly logger: ILogger,
  ) {}

  async scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>> {
    if (!dto.sessionId || !dto.token) return invalidQr();

    const recordedAt = new Date().toISOString();
    const nowSeconds = Math.floor(Date.now() / 1000);
    const entry = { sessionId: dto.sessionId, studentId, tokenAtScan: dto.token, recordedAt };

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
              .then((count) => { if (count >= FLUSH_THRESHOLD) flushForSession(dto.sessionId).catch(() => {}); })
              .catch(() => {});
          }
          return this.handleAtomicResult(result, cachedSession.sessionNumber);
        }
        cachedSession = null;
      }
    } catch (e) {
      this.logger.warn("[AttendanceBaseService.scan] Valkey unavailable, falling back to DB path", { sessionId: dto.sessionId, studentId, error: e });
    }

    let sessionNumber: number;
    let subjectId: number | undefined;

    if (cachedSession) {
      if (cachedSession.token !== dto.token) return invalidQr();
      if (nowSeconds > cachedSession.expiresAtUnix) return expiredQr();
      sessionNumber = cachedSession.sessionNumber;
      subjectId = cachedSession.subjectId;
    } else {
      const sessionResult = await this.sessionRepo.findById(dto.sessionId);
      if (!sessionResult.ok) return sessionResult;
      const session = sessionResult.value;
      if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      if (session.qrToken !== dto.token) return invalidQr();
      if (new Date() > session.qrExpiresAt) return expiredQr();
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
          return this.handleAtomicResult(result, sessionNumber);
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
    if (!sessionFallback.value) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const saveResult = await this.attendanceBaseRepo.save(studentResult.value, sessionFallback.value);
    if (!saveResult.ok) return saveResult;
    return successScan(sessionFallback.value.sessionNumber, saveResult.value.recordedAt);
  }

  private handleAtomicResult(result: string, sessionNumber: number): Result<ScanResult> {
    switch (result) {
      case "bad_token": return invalidQr();
      case "expired": return expiredQr();
      case "not_enrolled": return notEnrolled();
      case "duplicate": return duplicateAttendance();
      case "ok": return successScan(sessionNumber, new Date());
      default:
        return Err("Greška pri evidentiranju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
