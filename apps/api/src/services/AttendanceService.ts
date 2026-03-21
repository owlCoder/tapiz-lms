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

export class AttendanceService implements IAttendanceService {
  constructor(
    private readonly attendanceRepo: IAttendanceRepository,
    private readonly sessionRepo: ISessionRepository,
    private readonly studentRepo: IStudentRepository,
  ) {}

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
    const existingResult = await this.attendanceRepo.findByStudentAndSession(studentId, session.id);
    if (!existingResult.ok) return existingResult;
    if (existingResult.value) {
      return Err("Prisustvo je već evidentirano za ovaj termin", StatusByCode[ErrorCode.CONFLICT]);
    }
    const saveResult = await this.attendanceRepo.save(studentResult.value, session);
    if (!saveResult.ok) return saveResult;
    return Ok({ message: "Prisustvo je uspešno evidentirano!", sessionNumber: session.sessionNumber, recordedAt: saveResult.value.recordedAt });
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
}
