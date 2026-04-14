import { Result } from "../../../core/Result";
import { AttendanceStats, AttendanceMatrix } from "../../dto/attendance/AttendanceStats";
import { ScanQRDto } from "../../dto/attendance/ScanQRDto";
import { ScanResult } from "../../dto/attendance/ScanResult";
import { Attendance } from "../../models/Attendance";

export interface IAttendanceService {
  scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>>;
  getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>>;
  getAllBySubject(subjectId: number): Promise<Result<Attendance[]>>;
  getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>>;
  getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>>;
  manualAdd(subjectId: number, studentId: number, sessionId: number): Promise<Result<Attendance>>;
  manualDelete(attendanceId: number, subjectId: number): Promise<Result<void>>;
}