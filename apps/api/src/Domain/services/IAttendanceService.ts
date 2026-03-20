import type { Result } from "../../core/Result";
import type { Attendance } from "../../entities/Attendance";
import type { ScanQRDto } from "../dto/ScanQRDto";
import type { ScanResult } from "../dto/ScanResult";
import type { AttendanceStats, AttendanceMatrix } from "../dto/AttendanceStats";

export interface IAttendanceService {
  scan(studentId: number, dto: ScanQRDto): Promise<Result<ScanResult>>;
  getMyAttendance(studentId: number, subjectId: number): Promise<Result<{ attendances: Attendance[]; totalSessions: number }>>;
  getAllBySubject(subjectId: number): Promise<Result<Attendance[]>>;
  getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>>;
  getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>>;
}
