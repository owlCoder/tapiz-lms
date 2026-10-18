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
  findBySession(sessionId: number, assistantId: number): Promise<Result<Attendance[]>>;
  findAllBySubjectPaged(subjectId: number, page: number, limit: number): Promise<Result<{ rows: Attendance[]; total: number }>>;
  findByStudentAndSession(studentId: number, sessionId: number): Promise<Result<Attendance | null>>;
  findById(id: number): Promise<Result<Attendance | null>>;
  /** True if this student already has an attendance row for a DIFFERENT session of the same
   * (subject, sessionType) owned by a DIFFERENT assistant than `excludeAssistantId` — enforces
   * the "student locks to first-scanned assistant" rule on the DB-fallback path. */
  findConflictingAssistantAttendance(studentId: number, subjectId: number, sessionType: SessionType, excludeAssistantId: number): Promise<Result<boolean>>;
  save(student: Student, session: Session): Promise<Result<Attendance>>;
  saveOrSkipDuplicate(student: Student, session: Session): Promise<Result<Attendance>>;
  saveBulk(studentIds: number[], sessionId: number): Promise<Result<{ added: number[]; duplicates: number[] }>>;
  deleteById(id: number): Promise<Result<void>>;
  countByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<number>>;
}