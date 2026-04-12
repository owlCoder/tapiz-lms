import type { Result } from "../../core/Result";
import type { ScanQRDto } from "../dto/ScanQRDto";
import type { ScanResult } from "../dto/ScanResult";
import type { AttendanceStats, AttendanceMatrix } from "../dto/AttendanceStats";
import type { Attendance } from "../../Domain/models/Attendance";

export interface IAttendanceService {
  scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>>;
  getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>>;
  getAllBySubject(subjectId: number): Promise<Result<Attendance[]>>;
  getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>>;
  getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>>;
  manualAdd(subjectId: number, studentId: number, sessionId: number): Promise<Result<Attendance>>;
  manualDelete(attendanceId: number, subjectId: number): Promise<Result<void>>;
}
