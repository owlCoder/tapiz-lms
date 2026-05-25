import { Result } from "@shared/result";
import { ScanQRDto } from "@Domain/dto/attendance/ScanQRDto";
import { ScanResult } from "@Domain/dto/attendance/ScanResult";
import { Attendance } from "@Domain/models/Attendance";

export interface IAttendanceBaseService {
  scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>>;
  getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>>;
  getAllBySubject(subjectId: number): Promise<Result<Attendance[]>>;
  manualAdd(subjectId: number, studentId: number, sessionId: number): Promise<Result<Attendance>>;
  manualBulkAdd(subjectId: number, studentIds: number[], sessionId: number): Promise<Result<{ added: number[]; duplicates: number[]; invalidStudents: number[] }>>;
  manualDelete(attendanceId: number, subjectId: number): Promise<Result<void>>;
}