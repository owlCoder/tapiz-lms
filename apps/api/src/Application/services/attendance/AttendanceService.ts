import type { SessionBufferStatus, SessionRosterEntry } from "../../../Domain/dto/attendance/SessionRosterEntry";
import type { IAttendanceService } from "../../../Domain/services/attendance/IAttendanceService";
import type { IAttendanceBaseService } from "../../../Domain/services/attendance/IAttendanceCoreService";
import type { IAttendanceStatisticsService, StudentStatsPagedInput } from "../../../Domain/services/attendance/IAttendanceStatisticsService";
import type { Result } from "../../../shared/result";
import type { Attendance } from "../../../Domain/models/attendance/Attendance";
import type { AttendanceStats, AttendanceMatrix } from "../../../Domain/dto/attendance/AttendanceStats";
import type { AttendanceWeeklyTrend } from "../../../Domain/dto/attendance/AttendanceWeeklyTrend";
import type { AttendanceHeatmap } from "../../../Domain/dto/attendance/AttendanceHeatmap";
import type { AttendanceSubjectSummary } from "../../../Domain/dto/attendance/AttendanceSubjectSummary";
import type { StudentStatsRow } from "../../../Domain/dto/attendance/StudentStatsRow";
import type { ScanQRDto } from "../../../Domain/dto/attendance/ScanQRDto";
import type { ScanResult } from "../../../Domain/dto/attendance/ScanResult";
import type { ScanStudentQRDto } from "../../../Domain/dto/attendance/ScanStudentQRDto";
import type { ScanStudentResult } from "../../../Domain/dto/attendance/ScanStudentResult";
import type { StudentQrTokenResult } from "../../../Domain/dto/attendance/StudentQrTokenResult";
import type { PageQuery, PageResult } from "../../../shared/pagination";

export class AttendanceService implements IAttendanceService {
  constructor(
    private readonly core: IAttendanceBaseService,
    private readonly stats: IAttendanceStatisticsService,
  ) {}

  scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>> { return this.core.scan(studentId, dto); }
  issueStudentQr(studentId: number, firstName: string, lastName: string): Promise<Result<StudentQrTokenResult>> { return this.core.issueStudentQr(studentId, firstName, lastName); }
  scanStudent(assistantId: number, dto: ScanStudentQRDto): Promise<Result<ScanStudentResult>> { return this.core.scanStudent(assistantId, dto); }
  getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>> { return this.core.getMyAttendance(studentId, subjectId); }
  getMyAllAttendance(studentId: number): Promise<Result<AttendanceSubjectSummary[]>> { return this.core.getMyAllAttendance(studentId); }
  getAllBySubjectPaged(subjectId: number, assistantId: number, query: PageQuery): Promise<Result<PageResult<Attendance>>> { return this.core.getAllBySubjectPaged(subjectId, assistantId, query); }
  manualAdd(subjectId: number, studentId: number, sessionId: number, assistantId: number): Promise<Result<Attendance>> { return this.core.manualAdd(subjectId, studentId, sessionId, assistantId); }
  manualBulkAdd(subjectId: number, studentIds: number[], sessionId: number, assistantId: number): Promise<Result<{ added: number[]; duplicates: number[]; invalidStudents: number[] }>> { return this.core.manualBulkAdd(subjectId, studentIds, sessionId, assistantId); }
  manualDelete(attendanceId: number, subjectId: number, assistantId: number): Promise<Result<void>> { return this.core.manualDelete(attendanceId, subjectId, assistantId); }
  getSessionRoster(sessionId: number, assistantId: number): Promise<Result<SessionRosterEntry[]>> { return this.core.getSessionRoster(sessionId, assistantId); }
  getSessionBuffer(sessionId: number, assistantId: number): Promise<Result<SessionBufferStatus>> { return this.core.getSessionBuffer(sessionId, assistantId); }
  getBySession(sessionId: number, assistantId: number): Promise<Result<Attendance[]>> { return this.core.getBySession(sessionId, assistantId); }

  getStatsBySubject(subjectId: number, assistantId: number): Promise<Result<AttendanceStats>> { return this.stats.getStatsBySubject(subjectId, assistantId); }
  getMatrixBySubject(subjectId: number, assistantId: number): Promise<Result<AttendanceMatrix>> { return this.stats.getMatrixBySubject(subjectId, assistantId); }
  getStudentStatsPaged(input: StudentStatsPagedInput): Promise<Result<PageResult<StudentStatsRow>>> { return this.stats.getStudentStatsPaged(input); }
  getWeeklyTrend(subjectId: number, assistantId: number): Promise<Result<AttendanceWeeklyTrend>> { return this.stats.getWeeklyTrend(subjectId, assistantId); }
  getHeatmap(subjectId: number, assistantId: number, minSessions: number): Promise<Result<AttendanceHeatmap>> { return this.stats.getHeatmap(subjectId, assistantId, minSessions); }
}
