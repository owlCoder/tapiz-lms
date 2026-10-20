import type { SessionBufferStatus, SessionRosterEntry } from "../../dto/attendance/SessionRosterEntry";
import { Result } from "../../../shared/result";
import { ScanQRDto } from "../../dto/attendance/ScanQRDto";
import { ScanResult } from "../../dto/attendance/ScanResult";
import { ScanStudentQRDto } from "../../dto/attendance/ScanStudentQRDto";
import { ScanStudentResult } from "../../dto/attendance/ScanStudentResult";
import { StudentQrTokenResult } from "../../dto/attendance/StudentQrTokenResult";
import { Attendance } from "../../models/attendance/Attendance";
import type { AttendanceSubjectSummary } from "../../dto/attendance/AttendanceSubjectSummary";
import { PageQuery, PageResult } from "../../../shared/pagination";

export interface IAttendanceBaseService {
  scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>>;
  issueStudentQr(studentId: number, firstName: string, lastName: string): Promise<Result<StudentQrTokenResult>>;
  scanStudent(assistantId: number, dto: ScanStudentQRDto): Promise<Result<ScanStudentResult>>;
  getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>>;
  getMyAllAttendance(studentId: number): Promise<Result<AttendanceSubjectSummary[]>>;
  getAllBySubjectPaged(subjectId: number, assistantId: number, query: PageQuery): Promise<Result<PageResult<Attendance>>>;
  manualAdd(subjectId: number, studentId: number, sessionId: number, assistantId: number): Promise<Result<Attendance>>;
  manualBulkAdd(subjectId: number, studentIds: number[], sessionId: number, assistantId: number): Promise<Result<{ added: number[]; duplicates: number[]; invalidStudents: number[] }>>;
  manualDelete(attendanceId: number, subjectId: number, assistantId: number): Promise<Result<void>>;
  getSessionRoster(sessionId: number, assistantId: number): Promise<Result<SessionRosterEntry[]>>;
  getSessionBuffer(sessionId: number, assistantId: number): Promise<Result<SessionBufferStatus>>;
  getBySession(sessionId: number, assistantId: number): Promise<Result<Attendance[]>>;
}