import type { SessionRosterEntry, PendingRosterScan } from "../../dto/attendance/SessionRosterEntry";
import { Result } from "../../../shared/result";
import { Attendance } from "../../models/attendance/Attendance";
import { Session } from "../../models/Session";
import { Student } from "../../models/Student";
import type { AttendanceSubjectSummary } from "../../dto/attendance/AttendanceSubjectSummary";
import { SessionType } from "../../types";

export interface IAttendanceBaseRepository {
  findByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<Attendance[]>>;
  findAllSubjectsSummaryForStudent(studentId: number): Promise<Result<AttendanceSubjectSummary[]>>;
  findAllBySubject(subjectId: number): Promise<Result<Attendance[]>>;
  findSessionRoster(sessionId: number, pending: PendingRosterScan[]): Promise<Result<SessionRosterEntry[]>>;
  findBySession(sessionId: number): Promise<Result<Attendance[]>>;
  findAllBySubjectPaged(subjectId: number, page: number, limit: number): Promise<Result<{ rows: Attendance[]; total: number }>>;
  findByStudentAndSession(studentId: number, sessionId: number): Promise<Result<Attendance | null>>;
  findById(id: number): Promise<Result<Attendance | null>>;
  /** True if this student already attended the numbered term with any assistant. */
  findByStudentAndTerm(studentId: number, subjectId: number, sessionType: SessionType, sessionNumber: number): Promise<Result<boolean>>;
  save(student: Student, session: Session): Promise<Result<Attendance>>;
  saveOrSkipDuplicate(student: Student, session: Session): Promise<Result<Attendance>>;
  saveBulk(studentIds: number[], sessionId: number): Promise<Result<{ added: number[]; duplicates: number[] }>>;
  deleteById(id: number): Promise<Result<void>>;
  countByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<number>>;
}
