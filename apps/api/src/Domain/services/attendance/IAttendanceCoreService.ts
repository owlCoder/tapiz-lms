import { Result } from "../../../shared/result";
import { ScanQRDto } from "../../dto/attendance/ScanQRDto";
import { ScanResult } from "../../dto/attendance/ScanResult";
import { Attendance } from "../../models/Attendance";
import { PageQuery, PageResult } from "../../../shared/pagination";

export interface IAttendanceBaseService {
  scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>>;
  getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>>;
  getAllBySubject(subjectId: number, assistantId: number): Promise<Result<Attendance[]>>;
  getAllBySubjectPaged(subjectId: number, assistantId: number, query: PageQuery): Promise<Result<PageResult<Attendance>>>;
  manualAdd(subjectId: number, studentId: number, sessionId: number, assistantId: number): Promise<Result<Attendance>>;
  manualBulkAdd(subjectId: number, studentIds: number[], sessionId: number, assistantId: number): Promise<Result<{ added: number[]; duplicates: number[]; invalidStudents: number[] }>>;
  manualDelete(attendanceId: number, subjectId: number, assistantId: number): Promise<Result<void>>;
}