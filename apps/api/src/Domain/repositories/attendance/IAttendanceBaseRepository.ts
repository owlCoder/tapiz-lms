import { Result } from "../../../shared/result";
import { Attendance } from "../../models/Attendance";
import { Session } from "../../models/Session";
import { Student } from "../../models/Student";
import type { AttendanceSubjectSummary } from "../../dto/attendance/AttendanceSubjectSummary";

export interface IAttendanceBaseRepository {
  findByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<Attendance[]>>;
  findAllSubjectsSummaryForStudent(studentId: number): Promise<Result<AttendanceSubjectSummary[]>>;
  findAllBySubject(subjectId: number): Promise<Result<Attendance[]>>;
  findBySession(sessionId: number, assistantId: number): Promise<Result<Attendance[]>>;
  findAllBySubjectPaged(subjectId: number, page: number, limit: number): Promise<Result<{ rows: Attendance[]; total: number }>>;
  findByStudentAndSession(studentId: number, sessionId: number): Promise<Result<Attendance | null>>;
  findById(id: number): Promise<Result<Attendance | null>>;
  save(student: Student, session: Session): Promise<Result<Attendance>>;
  saveOrSkipDuplicate(student: Student, session: Session): Promise<Result<Attendance>>;
  saveBulk(studentIds: number[], sessionId: number): Promise<Result<{ added: number[]; duplicates: number[] }>>;
  deleteById(id: number): Promise<Result<void>>;
  countByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<number>>;
}