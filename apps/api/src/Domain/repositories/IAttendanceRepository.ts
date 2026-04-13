import type { Result } from "../../core/Result";
import type { Attendance } from "../../Domain/models/Attendance";
import type { Student } from "../../Domain/models/Student";
import type { Session } from "../../Domain/models/Session";
import { AttendanceMatrix, AttendanceStats } from "../dto/attendance/AttendanceStats";

export interface IAttendanceRepository {
  findByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<Attendance[]>>;
  findAllBySubject(subjectId: number): Promise<Result<Attendance[]>>;
  findByStudentAndSession(studentId: number, sessionId: number): Promise<Result<Attendance | null>>;
  findById(id: number): Promise<Result<Attendance | null>>;
  isStudentEnrolled(studentId: number, subjectId: number): Promise<Result<boolean>>;
  save(student: Student, session: Session): Promise<Result<Attendance>>;
  deleteById(id: number): Promise<Result<void>>;
  countByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<number>>;
  getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>>;
  getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>>;
}
