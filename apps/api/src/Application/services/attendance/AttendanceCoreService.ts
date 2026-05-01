import { IAttendanceBaseService } from "../../../Domain/services/attendance/IAttendanceCoreService";
import { IAttendanceBaseRepository } from "../../../Domain/repositories/attendance/IAttendanceBaseRepository";
import { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { ScanQRDto } from "../../../Domain/dto/attendance/ScanQRDto";
import { ScanResult } from "../../../Domain/dto/attendance/ScanResult";
import { Attendance } from "../../../Domain/models/Attendance";
import { Student } from "../../../Domain/models/Student";
import { Result, Err, Ok } from "../../../core/Result";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";
import { bufferScan, hasPendingOrCommitted } from "../../../Infrastructure/cache/attendanceBuffer";
import { getSessionScanCache, isEnrolledCached } from "../../../Infrastructure/cache/scanCache";

export class AttendanceBaseService implements IAttendanceBaseService {
  constructor(
    private attendanceBaseRepo: IAttendanceBaseRepository,
    private enrollmentChecker: IEnrollmentChecker,
    private sessionRepo: ISessionBaseRepository,
    private studentRepo: IStudentBaseRepository,
    private subjectRepo: ISubjectBaseRepository,
    private notificationRepo: INotificationBaseRepository,
  ) {}

  async scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>> {
    if (!dto.sessionId || !dto.token)
      return Err("Neispravan QR kod", StatusByCode[ErrorCode.VALIDATION]);

    let sessionNumber: number;
    let subjectId: number | undefined;
    let expiresAt: Date;

    const cachedSession = await getSessionScanCache(dto.sessionId);
    if (cachedSession) {
      if (cachedSession.token !== dto.token)
        return Err("Neispravan QR kod", StatusByCode[ErrorCode.VALIDATION]);
      expiresAt = new Date(cachedSession.expiresAt);
      if (new Date() > expiresAt)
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
      expiresAt = session.qrExpiresAt;
    }

    if (subjectId !== undefined) {
      const cachedEnrolled = await isEnrolledCached(studentId, subjectId);
      if (cachedEnrolled === null) {
        const enrolledResult = await this.enrollmentChecker.isStudentEnrolled(studentId, subjectId);
        if (!enrolledResult.ok) return enrolledResult;
        if (!enrolledResult.value) return Err("Niste upisani na ovaj predmet.", StatusByCode[ErrorCode.FORBIDDEN]);
      } else if (!cachedEnrolled) {
        return Err("Niste upisani na ovaj predmet.", StatusByCode[ErrorCode.FORBIDDEN]);
      }
    }

    let alreadyExists: boolean;
    try {
      alreadyExists = await hasPendingOrCommitted(dto.sessionId, studentId);
    } catch {
      const existingResult = await this.attendanceBaseRepo.findByStudentAndSession(studentId, dto.sessionId);
      if (!existingResult.ok) return existingResult;
      alreadyExists = !!existingResult.value;
    }
    if (alreadyExists) return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);

    const recordedAt = new Date().toISOString();
    let bufferResult: "ok" | "duplicate";
    try {
      bufferResult = await bufferScan({ sessionId: dto.sessionId, studentId, tokenAtScan: dto.token, recordedAt });
    } catch {
      const studentResult = await this.studentRepo.findByIdFull(studentId);
      if (!studentResult.ok) return studentResult;
      const sessionResult = await this.sessionRepo.findById(dto.sessionId);
      if (!sessionResult.ok) return sessionResult;
      if (!sessionResult.value) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
      const saveResult = await this.attendanceBaseRepo.save(studentResult.value, sessionResult.value);
      if (!saveResult.ok) return saveResult;
      if (subjectId) this.checkAndNotify(studentId, subjectId, studentResult.value).catch(() => {});
      return Ok({ message: "Prisustvo je uspešno evidentirano!", sessionNumber, recordedAt: saveResult.value.recordedAt });
    }

    if (bufferResult === "duplicate") return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);

    if (subjectId) {
      this.studentRepo.findByIdFull(studentId)
        .then((r) => { if (r.ok) this.checkAndNotify(studentId, subjectId!, r.value).catch(() => {}); })
        .catch(() => {});
    }

    return Ok({ message: "Prisustvo je uspešno evidentirano!", sessionNumber, recordedAt: new Date(recordedAt) });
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

  async getAllBySubject(subjectId: number): Promise<Result<Attendance[]>> {
    return this.attendanceBaseRepo.findAllBySubject(subjectId);
  }

  async manualAdd(subjectId: number, studentId: number, sessionId: number): Promise<Result<Attendance>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (session.subject?.id !== subjectId) return Err("Termin ne pripada ovom predmetu", StatusByCode[ErrorCode.VALIDATION]);
    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;
    const existingResult = await this.attendanceBaseRepo.findByStudentAndSession(studentId, sessionId);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);
    return this.attendanceBaseRepo.save(studentResult.value, session);
  }

  async manualDelete(attendanceId: number, subjectId: number): Promise<Result<void>> {
    const attendanceResult = await this.attendanceBaseRepo.findById(attendanceId);
    if (!attendanceResult.ok) return attendanceResult;
    const attendance = attendanceResult.value;
    if (!attendance) return Err("Prisustvo nije pronađeno", StatusByCode[ErrorCode.NOT_FOUND]);
    if (attendance.session.subject?.id !== subjectId) return Err("Nemate pristup ovom prisustvu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.attendanceBaseRepo.deleteById(attendanceId);
  }

  private async checkAndNotify(studentId: number, subjectId: number, student: Student): Promise<void> {
    try {
      const subjectResult = await this.subjectRepo.findById(subjectId);
      if (!subjectResult.ok || !subjectResult.value) return;
      const subject = subjectResult.value;
      const totalSessionsResult = await this.sessionRepo.countBySubject(subjectId);
      if (!totalSessionsResult.ok || totalSessionsResult.value === 0) return;
      const attendedResult = await this.attendanceBaseRepo.countByStudentAndSubject(studentId, subjectId);
      if (!attendedResult.ok) return;
      const maxAbsences = subject.absenceThreshold;
      const currentAbsences = totalSessionsResult.value - attendedResult.value;
      const remaining = maxAbsences - currentAbsences;
      let type: "ABSENCE_WARNING" | "THRESHOLD_EXCEEDED" | null = null;
      let message = "";
      if (remaining < 0) {
        type = "THRESHOLD_EXCEEDED";
        message = `Prekoračili ste dozvoljeni broj izostanaka na predmetu "${subject.name}". Izostanci: ${currentAbsences} od ${maxAbsences} dozvoljenih.`;
      } else if (remaining <= 2) {
        type = "ABSENCE_WARNING";
        const word = ({ 0: "izostanaka", 1: "izostanak", 2: "izostanka" } as Record<number, string>)[remaining] ?? "izostanka";
        message = `Pažnja! Na predmetu "${subject.name}" vam je ostalo još ${remaining} dozvoljeni ${word}. Izostanci: ${currentAbsences}/${maxAbsences}.`;
      }
      if (!type) return;
      const existsResult = await this.notificationRepo.existsUnread(studentId, subjectId, type);
      if (!existsResult.ok || existsResult.value) return;
      await this.notificationRepo.create(student, subject, type, message);
    } catch { /* fire-and-forget */ }
  }
}
