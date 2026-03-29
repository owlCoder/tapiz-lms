import type { IAttendanceService } from "../Domain/services/IAttendanceService";
import type { ScanQRDto } from "../Domain/dto/ScanQRDto";
import type { ScanResult } from "../Domain/dto/ScanResult";
import type { AttendanceStats, AttendanceMatrix } from "../Domain/dto/AttendanceStats";
import type { IAttendanceRepository } from "../Domain/repositories/IAttendanceRepository";
import type { ISessionRepository } from "../Domain/repositories/ISessionRepository";
import type { IStudentRepository } from "../Domain/repositories/IStudentRepository";
import type { Attendance } from "../entities/Attendance";
import { ErrorCode, StatusByCode } from "../core/ErrorCode";
import { Result, Err, Ok } from "../core/Result";
import { NotificationRepository } from "../Database/repositories/NotificationRepository";
import { SubjectRepository } from "../Database/repositories/SubjectRepository";

export class AttendanceService implements IAttendanceService {
  private notificationRepo = new NotificationRepository();
  private subjectRepo = new SubjectRepository();

  constructor(
    private readonly attendanceRepo: IAttendanceRepository,
    private readonly sessionRepo: ISessionRepository,
    private readonly studentRepo: IStudentRepository,
  ) { }

  async scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>> {
    if (!dto.sessionId || !dto.token) {
      return Err("Neispravan QR kod", StatusByCode[ErrorCode.VALIDATION]);
    }
    const sessionResult = await this.sessionRepo.findById(dto.sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (session.qrToken !== dto.token) return Err("Neispravan QR kod", StatusByCode[ErrorCode.VALIDATION]);
    if (new Date() > session.qrExpiresAt) {
      return Err("QR kod je istekao. Zamolite asistenta da generiše novi.", StatusByCode[ErrorCode.GONE]);
    }
    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;

    const subjectId = session.subject?.id;
    if (subjectId) {
      const enrolledResult = await this.attendanceRepo.isStudentEnrolled(studentId, subjectId);
      if (!enrolledResult.ok) return enrolledResult;
      if (!enrolledResult.value) {
        return Err("Niste upisani na ovaj predmet.", StatusByCode[ErrorCode.FORBIDDEN]);
      }
    }

    const existingResult = await this.attendanceRepo.findByStudentAndSession(studentId, session.id);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) {
      return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);
    }
    const saveResult = await this.attendanceRepo.save(studentResult.value, session);
    if (!saveResult.ok) return saveResult;

    // Feature 1: Trigger absence notification check (non-blocking)
    if (subjectId) {
      this.checkAndNotify(studentId, subjectId, studentResult.value).catch(() => { });
    }

    return Ok({
      message: "Prisustvo je uspešno evidentirano!",
      sessionNumber: session.sessionNumber,
      recordedAt: saveResult.value.recordedAt,
    });
  }

  private async checkAndNotify(studentId: number, subjectId: number, student: any): Promise<void> {
    try {
      // Provera upisa — neupisani studenti ne dobijaju obaveštenja
      const enrolledResult = await this.attendanceRepo.isStudentEnrolled(studentId, subjectId);
      if (!enrolledResult.ok || !enrolledResult.value) return;

      const subjectResult = await this.subjectRepo.findById(subjectId);
      if (!subjectResult.ok || !subjectResult.value) return;
      const subject = subjectResult.value;

      const totalSessionsResult = await this.sessionRepo.countBySubject(subjectId);
      if (!totalSessionsResult.ok || totalSessionsResult.value === 0) return;
      const totalSessions = totalSessionsResult.value;

      const attendedResult = await this.attendanceRepo.countByStudentAndSubject(studentId, subjectId);
      if (!attendedResult.ok) return;
      const attended = attendedResult.value;

      const maxAbsences = subject.absenceThreshold;
      const currentAbsences = totalSessions - attended;
      const remainingAllowed = maxAbsences - currentAbsences;

      let type: "ABSENCE_WARNING" | "THRESHOLD_EXCEEDED" | null = null;
      let message = "";

      if (remainingAllowed < 0) {
        type = "THRESHOLD_EXCEEDED";
        message = `Prekoračili ste dozvoljeni broj izostanaka na predmetu "${subject.name}". Izostanci: ${currentAbsences} od ${maxAbsences} dozvoljenih.`;
      } else if (remainingAllowed <= 2) {
        type = "ABSENCE_WARNING";
        const wordMap: Record<number, string> = { 0: "izostanaka", 1: "izostanak", 2: "izostanka" };
        const word = wordMap[remainingAllowed] ?? "izostanka";
        message = `Pažnja! Na predmetu "${subject.name}" vam je ostalo još ${remainingAllowed} dozvoljeni ${word}. Izostanci: ${currentAbsences}/${maxAbsences}.`;
      }

      if (!type) return;

      const existsResult = await this.notificationRepo.existsUnread(studentId, subjectId, type);
      if (!existsResult.ok || existsResult.value) return;

      await this.notificationRepo.create(student, subject, type, message);
    } catch {
      // swallow — notification failure must never break scan
    }
  }

  async getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>> {
    const attendancesResult = await this.attendanceRepo.findByStudentAndSubject(studentId, subjectId);
    if (!attendancesResult.ok) return attendancesResult;
    const countResult = await this.sessionRepo.countBySubject(subjectId);
    if (!countResult.ok) return countResult;
    return Ok({ attendances: attendancesResult.value, totalSessions: countResult.value });
  }

  async getAllBySubject(subjectId: number): Promise<Result<Attendance[]>> {
    return this.attendanceRepo.findAllBySubject(subjectId);
  }

  async getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    return this.attendanceRepo.getStatsBySubject(subjectId);
  }

  async getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>> {
    return this.attendanceRepo.getMatrixBySubject(subjectId);
  }

  async manualAdd(subjectId: number, studentId: number, sessionId: number): Promise<Result<Attendance>> {
    const sessionResult = await this.sessionRepo.findById(sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const sessionSubjectId = (session as any).subject?.id;
    if (sessionSubjectId !== subjectId) {
      return Err("Termin ne pripada ovom predmetu", StatusByCode[ErrorCode.VALIDATION]);
    }

    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;
    if (!studentResult.value) return Err("Student nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const existingResult = await this.attendanceRepo.findByStudentAndSession(studentId, sessionId);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) {
      return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);
    }

    return this.attendanceRepo.save(studentResult.value, session);
  }

  async manualDelete(attendanceId: number, subjectId: number): Promise<Result<void>> {
    const attendanceResult = await this.attendanceRepo.findById(attendanceId);
    if (!attendanceResult.ok) return attendanceResult;
    const attendance = attendanceResult.value;
    if (!attendance) return Err("Prisustvo nije pronađeno", StatusByCode[ErrorCode.NOT_FOUND]);

    const sessionSubjectId = (attendance.session as any).subject?.id;
    if (sessionSubjectId !== subjectId) {
      return Err("Nemate pristup ovom prisustvu", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    return this.attendanceRepo.deleteById(attendanceId);
  }
}
