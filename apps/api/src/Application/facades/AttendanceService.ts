import { Result } from "../../core/Result";
import { AttendanceStats, AttendanceMatrix } from "../../Domain/dto/attendance/AttendanceStats";
import { ScanQRDto } from "../../Domain/dto/attendance/ScanQRDto";
import { ScanResult } from "../../Domain/dto/attendance/ScanResult";
import { Attendance } from "../../Domain/models/Attendance";
import { IAttendanceCoreService } from "../../Domain/services/attendance/IAttendanceCoreService";
import { IAttendanceStatisticsService } from "../../Domain/services/attendance/IAttendanceStatisticsService";
import { IAttendanceService } from "../../Domain/services/facades/IAttendanceService";

export class AttendanceServiceFacade implements IAttendanceService {
  constructor(
    private coreService: IAttendanceCoreService,
    private statsService: IAttendanceStatisticsService,
  ) {}

  scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>> {
    return this.coreService.scan(studentId, dto);
  }

  getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>> {
    return this.coreService.getMyAttendance(studentId, subjectId);
  }

  getAllBySubject(subjectId: number): Promise<Result<Attendance[]>> {
    return this.coreService.getAllBySubject(subjectId);
  }

  getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    return this.statsService.getStatsBySubject(subjectId);
  }

  getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>> {
    return this.statsService.getMatrixBySubject(subjectId);
  }

  manualAdd(subjectId: number, studentId: number, sessionId: number): Promise<Result<Attendance>> {
    return this.coreService.manualAdd(subjectId, studentId, sessionId);
  }

  manualDelete(attendanceId: number, subjectId: number): Promise<Result<void>> {
    return this.coreService.manualDelete(attendanceId, subjectId);
  }
}