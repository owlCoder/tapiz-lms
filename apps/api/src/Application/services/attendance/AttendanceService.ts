import type { IAttendanceService } from "../../../Domain/services/attendance/IAttendanceService";
import type { IAttendanceBaseService } from "../../../Domain/services/attendance/IAttendanceCoreService";
import type { IAttendanceStatisticsService } from "../../../Domain/services/attendance/IAttendanceStatisticsService";
import type { Result } from "../../../shared/result";
import type { Attendance } from "../../../Domain/models/Attendance";
import type { AttendanceStats, AttendanceMatrix } from "../../../Domain/dto/attendance/AttendanceStats";
import type { StudentStatsRow } from "../../../Domain/dto/attendance/StudentStatsRow";
import type { ScanQRDto } from "../../../Domain/dto/attendance/ScanQRDto";
import type { ScanResult } from "../../../Domain/dto/attendance/ScanResult";
import type { PageQuery, PageResult } from "../../../shared/pagination";

export class AttendanceService implements IAttendanceService {
  constructor(
    private readonly core: IAttendanceBaseService,
    private readonly stats: IAttendanceStatisticsService,
  ) {}

  scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>> { return this.core.scan(studentId, dto); }
  getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>> { return this.core.getMyAttendance(studentId, subjectId); }
  getAllBySubject(subjectId: number): Promise<Result<Attendance[]>> { return this.core.getAllBySubject(subjectId); }
  manualAdd(subjectId: number, studentId: number, sessionId: number): Promise<Result<Attendance>> { return this.core.manualAdd(subjectId, studentId, sessionId); }
  manualBulkAdd(subjectId: number, studentIds: number[], sessionId: number): Promise<Result<{ added: number[]; duplicates: number[]; invalidStudents: number[] }>> { return this.core.manualBulkAdd(subjectId, studentIds, sessionId); }
  manualDelete(attendanceId: number, subjectId: number): Promise<Result<void>> { return this.core.manualDelete(attendanceId, subjectId); }

  getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> { return this.stats.getStatsBySubject(subjectId); }
  getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>> { return this.stats.getMatrixBySubject(subjectId); }
  getStudentStatsPaged(subjectId: number, query: PageQuery, search: string | undefined, sortKey: string, sortDir: "asc" | "desc", absenceThreshold: number): Promise<Result<PageResult<StudentStatsRow>>> { return this.stats.getStudentStatsPaged(subjectId, query, search, sortKey, sortDir, absenceThreshold); }
}
