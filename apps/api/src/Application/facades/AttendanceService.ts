import { Result } from "../../shared/result";
import { AttendanceStats, AttendanceMatrix } from "../../Domain/dto/attendance/AttendanceStats";
import { StudentStatsRow } from "../../Domain/dto/attendance/StudentStatsRow";
import { ScanQRDto } from "../../Domain/dto/attendance/ScanQRDto";
import { ScanResult } from "../../Domain/dto/attendance/ScanResult";
import { Attendance } from "../../Domain/models/Attendance";
import { IAttendanceBaseService } from "../../Domain/services/attendance/IAttendanceCoreService";
import { IAttendanceStatisticsService } from "../../Domain/services/attendance/IAttendanceStatisticsService";
import { IAttendanceService } from "../../Domain/services/facades/IAttendanceService";
import { PageQuery, PageResult } from "../../shared/pagination";

export class AttendanceServiceFacade implements IAttendanceService {
  constructor(
    private coreService: IAttendanceBaseService,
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

  manualBulkAdd(subjectId: number, studentIds: number[], sessionId: number): Promise<Result<{ added: number[]; duplicates: number[]; invalidStudents: number[] }>> {
    return this.coreService.manualBulkAdd(subjectId, studentIds, sessionId);
  }

  manualDelete(attendanceId: number, subjectId: number): Promise<Result<void>> {
    return this.coreService.manualDelete(attendanceId, subjectId);
  }

  getStudentStatsPaged(subjectId: number, query: PageQuery, search: string | undefined, sortKey: string, sortDir: "asc" | "desc", absenceThreshold: number): Promise<Result<PageResult<StudentStatsRow>>> {
    return this.statsService.getStudentStatsPaged(subjectId, query, search, sortKey, sortDir, absenceThreshold);
  }
}