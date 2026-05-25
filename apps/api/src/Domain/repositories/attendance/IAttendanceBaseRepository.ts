import { Result } from "@shared/result";
import { Attendance } from "@Domain/models/Attendance";
import { Session } from "@Domain/models/Session";
import { Student } from "@Domain/models/Student";

export interface IAttendanceBaseRepository {
  findByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<Attendance[]>>;
  findAllBySubject(subjectId: number): Promise<Result<Attendance[]>>;
  findByStudentAndSession(studentId: number, sessionId: number): Promise<Result<Attendance | null>>;
  findById(id: number): Promise<Result<Attendance | null>>;
  save(student: Student, session: Session): Promise<Result<Attendance>>;
  saveBulk(studentIds: number[], sessionId: number): Promise<Result<{ added: number[]; duplicates: number[] }>>;
  deleteById(id: number): Promise<Result<void>>;
  countByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<number>>;
}