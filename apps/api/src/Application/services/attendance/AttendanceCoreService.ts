import { IAttendanceBaseService } from "../../../Domain/services/attendance/IAttendanceCoreService";
import { IAttendanceBaseRepository } from "../../../Domain/repositories/attendance/IAttendanceBaseRepository";
import { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import { ISessionBaseRepository } from "../../../Domain/repositories/session/ISessionBaseRepository";
import { IStudentBaseRepository } from "../../../Domain/repositories/student/IStudentBaseRepository";
import { ScanQRDto } from "../../../Domain/dto/attendance/ScanQRDto";
import { ScanResult } from "../../../Domain/dto/attendance/ScanResult";
import { Attendance } from "../../../Domain/models/Attendance";
import { Result, Err, Ok } from "../../../core/Result";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { INotificationBaseRepository } from "../../../Domain/repositories/notification/INotificationBaseRepository";
import { ISubjectBaseRepository } from "../../../Domain/repositories/subject/ISubjectBaseRepository";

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

    const sessionResult = await this.sessionRepo.findById(dto.sessionId);
    if (!sessionResult.ok) return sessionResult;
    const session = sessionResult.value;
    if (!session) return Err("Termin nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    if (session.qrToken !== dto.token) 
      return Err("Neispravan QR kod", StatusByCode[ErrorCode.VALIDATION]);
    if (new Date() > session.qrExpiresAt) 
      return Err("QR kod je istekao. Zamolite asistenta da generiše novi.", StatusByCode[ErrorCode.GONE]);

    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;

    const subjectId = session.subject?.id;
    if (subjectId) {
      const enrolledResult = await this.enrollmentChecker.isStudentEnrolled(studentId, subjectId);
      if (!enrolledResult.ok) return enrolledResult;
      if (!enrolledResult.value) 
        return Err("Niste upisani na ovaj predmet.", StatusByCode[ErrorCode.FORBIDDEN]);
    }

    const existingResult = await this.attendanceBaseRepo.findByStudentAndSession(studentId, session.id);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) 
      return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);

    const saveResult = await this.attendanceBaseRepo.save(studentResult.value, session);
    if (!saveResult.ok) return saveResult;

    // Fire-and-forget notification check
    if (subjectId) {
      this.checkAndNotify(studentId, subjectId, studentResult.value).catch(() => {});
    }

    return Ok({ 
      message: "Prisustvo je uspešno evidentirano!", 
      sessionNumber: session.sessionNumber, 
      recordedAt: saveResult.value.recordedAt 
    });
  }

  private async checkAndNotify(studentId: number, subjectId: number, student: any): Promise<void> {
    try {
      const subjectResult = await this.subjectRepo.findById(subjectId);
      if (!subjectResult.ok || !subjectResult.value) return;
      const subject = subjectResult.value;

      const totalSessionsResult = await this.sessionRepo.countBySubject(subjectId);
      if (!totalSessionsResult.ok || totalSessionsResult.value === 0) return;
      const totalSessions = totalSessionsResult.value;

      const attendedResult = await this.attendanceBaseRepo.countByStudentAndSubject(studentId, subjectId);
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
    } catch { /* fire-and-forget */ }
  }

  async getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>> {
    const attendancesResult = await this.attendanceBaseRepo.findByStudentAndSubject(studentId, subjectId);
    if (!attendancesResult.ok) return attendancesResult;
    const countResult = await this.sessionRepo.countBySubject(subjectId);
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
    if (session.subject?.id !== subjectId) 
      return Err("Termin ne pripada ovom predmetu", StatusByCode[ErrorCode.VALIDATION]);

    const studentResult = await this.studentRepo.findByIdFull(studentId);
    if (!studentResult.ok) return studentResult;

    const existingResult = await this.attendanceBaseRepo.findByStudentAndSession(studentId, sessionId);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) 
      return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);

    return this.attendanceBaseRepo.save(studentResult.value, session);
  }

  async manualDelete(attendanceId: number, subjectId: number): Promise<Result<void>> {
    const attendanceResult = await this.attendanceBaseRepo.findById(attendanceId);
    if (!attendanceResult.ok) return attendanceResult;
    const attendance = attendanceResult.value;
    if (!attendance) return Err("Prisustvo nije pronađeno", StatusByCode[ErrorCode.NOT_FOUND]);
    if (attendance.session.subject?.id !== subjectId) 
      return Err("Nemate pristup ovom prisustvu", StatusByCode[ErrorCode.FORBIDDEN]);
    return this.attendanceBaseRepo.deleteById(attendanceId);
  }
}