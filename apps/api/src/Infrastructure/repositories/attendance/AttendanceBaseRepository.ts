import type { SessionRosterEntry, PendingRosterScan } from "../../../Domain/dto/attendance/SessionRosterEntry";
import { eq, and, desc, sql, inArray, count } from "drizzle-orm";
import type { Db } from "../../db/index";
import { attendances, attendanceSummaries, sessions, subjects, students, studentSubjects, assistants } from "../../db/schema";
import { Attendance } from "../../../Domain/models/attendance/Attendance";
import { Student } from "../../../Domain/models/Student";
import { Session } from "../../../Domain/models/Session";
import { Subject } from "../../../Domain/models/Subject";
import { Assistant } from "../../../Domain/models/Assistant";
import { IAttendanceBaseRepository } from "../../../Domain/repositories/attendance/IAttendanceBaseRepository";
import type { AttendanceSubjectSummary } from "../../../Domain/dto/attendance/AttendanceSubjectSummary";
import { SessionType } from "../../../Domain/types";
import { MessageCode } from "../../../shared/errorCode";
import { Result, ErrCode } from "../../../shared/result";
import { repoTry } from "../repoTry";
import { insertAndReturn } from "../shared/mysqlWrites";
import { isDuplicateKeyError } from "../../../shared/databaseErrors";

function isDuplicateAttendance(error: unknown): boolean {
  return isDuplicateKeyError(error);
}

// Safe columns — never read passwordHash / sensitive auth fields for attendance display
const STUDENT_SAFE_COLS = {
  id: students.id,
  firstName: students.firstName,
  lastName: students.lastName,
  email: students.email,
  smer: students.smer,
  indexNumber: students.indexNumber,
  enrollmentYear: students.enrollmentYear,
  grupa: students.grupa,
  isActive: students.isActive,
};

function buildAttendance(
  row: typeof attendances.$inferSelect,
  student?: Partial<typeof students.$inferSelect>,
  session?: Partial<typeof sessions.$inferSelect>,
  subject?: typeof subjects.$inferSelect,
  assistant?: Partial<typeof assistants.$inferSelect>,
): Attendance {
  const a = new Attendance();
  a.id = row.id;
  a.recordedAt = row.recordedAt;
  if (student) a.student = Object.assign(new Student(), student);
  if (session) {
    const s = Object.assign(new Session(), session);
    if (subject) s.subject = Object.assign(new Subject(), subject);
    if (assistant) s.assistant = Object.assign(new Assistant(), assistant);
    a.session = s;
  }
  return a;
}

export class AttendanceBaseRepository implements IAttendanceBaseRepository {
  constructor(private readonly db: Db) {}

  findByStudentAndSubject(studentId: number, subjectId: number, limit = 500): Promise<Result<Attendance[]>> {
    return repoTry("AttendanceBaseRepository.findByStudentAndSubject", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ attendance: attendances, session: sessions })
        .from(attendances)
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
        .where(and(eq(attendances.student_id, studentId), eq(subjects.id, subjectId)))
        .orderBy(desc(attendances.recordedAt), desc(attendances.id))
        .limit(limit);
      return rows.map(r => buildAttendance(r.attendance, undefined, r.session));
    });
  }

  /** Caller authorizes subject access before reading this roster. Pending scans have no fake DB ids. */
  findSessionRoster(sessionId: number, pending: PendingRosterScan[]): Promise<Result<SessionRosterEntry[]>> {
    return repoTry("AttendanceBaseRepository.findSessionRoster", MessageCode.INTERNAL_ERROR, async () => {
      const projection = { id: students.id, firstName: students.firstName, lastName: students.lastName,
        indexNumber: students.indexNumber, enrollmentYear: students.enrollmentYear, smer: students.smer };
      const rows = await this.db.select({ student: projection, recordedAt: attendances.recordedAt })
        .from(attendances).innerJoin(students, eq(attendances.student_id, students.id))
        .where(eq(attendances.session_id, sessionId));
      const roster = new Map<number, SessionRosterEntry>(rows.map(row => [row.student.id,
        { student: row.student, recordedAt: row.recordedAt.toISOString() }]));
      const pendingTimes = new Map(pending.filter(row => !roster.has(row.studentId)).map(row => [row.studentId, row.recordedAt]));
      if (pendingTimes.size) {
        const profiles = await this.db.select(projection).from(students).where(inArray(students.id, [...pendingTimes.keys()]));
        for (const student of profiles) roster.set(student.id, { student, recordedAt: pendingTimes.get(student.id)! });
      }
      return [...roster.values()].sort((a, b) => b.recordedAt.localeCompare(a.recordedAt));
    });
  }

  findBySession(sessionId: number): Promise<Result<Attendance[]>> {
    return repoTry("AttendanceBaseRepository.findBySession", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ attendance: attendances, student: STUDENT_SAFE_COLS, session: sessions,
          assistant: { id: assistants.id, firstName: assistants.firstName, lastName: assistants.lastName } })
        .from(attendances)
        .innerJoin(students, eq(attendances.student_id, students.id))
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(eq(sessions.id, sessionId))
        .orderBy(desc(attendances.recordedAt), desc(attendances.id));
      return rows.map(r => buildAttendance(r.attendance, r.student, r.session, undefined, r.assistant ?? undefined));
    });
  }

  findAllBySubject(subjectId: number, limit = 2000): Promise<Result<Attendance[]>> {
    return repoTry("AttendanceBaseRepository.findAllBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ attendance: attendances, student: STUDENT_SAFE_COLS, session: sessions, assistant: assistants })
        .from(attendances)
        .innerJoin(students, eq(attendances.student_id, students.id))
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(eq(subjects.id, subjectId))
        .orderBy(desc(attendances.recordedAt), desc(attendances.id))
        .limit(limit);
      return rows.map(r => buildAttendance(r.attendance, r.student, r.session, undefined, r.assistant ?? undefined));
    });
  }

  findAllBySubjectPaged(subjectId: number, page: number, limit: number): Promise<Result<{ rows: Attendance[]; total: number }>> {
    return repoTry("AttendanceBaseRepository.findAllBySubjectPaged", MessageCode.INTERNAL_ERROR, async () => {
      const offset = (page - 1) * limit;
      const condition = eq(subjects.id, subjectId);

      const [rows, [{ total }]] = await Promise.all([
        this.db
          .select({ attendance: attendances, student: STUDENT_SAFE_COLS, session: sessions, assistant: assistants })
          .from(attendances)
          .innerJoin(students, eq(attendances.student_id, students.id))
          .innerJoin(sessions, eq(attendances.session_id, sessions.id))
          .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
          .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
          .where(condition)
          .orderBy(desc(attendances.recordedAt), desc(attendances.id))
          .limit(limit)
          .offset(offset),
        this.db
          .select({ total: count() })
          .from(attendances)
          .innerJoin(sessions, eq(attendances.session_id, sessions.id))
          .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
          .where(condition),
      ]);

      return { rows: rows.map(r => buildAttendance(r.attendance, r.student, r.session, undefined, r.assistant ?? undefined)), total };
    });
  }

  findByStudentAndSession(studentId: number, sessionId: number): Promise<Result<Attendance | null>> {
    return repoTry("AttendanceBaseRepository.findByStudentAndSession", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(attendances)
        .where(and(eq(attendances.student_id, studentId), eq(attendances.session_id, sessionId))).limit(1);
      if (!rows[0]) return null;
      return buildAttendance(rows[0]);
    });
  }

  findByStudentAndTerm(studentId: number, subjectId: number, sessionType: SessionType, sessionNumber: number): Promise<Result<boolean>> {
    return repoTry("AttendanceBaseRepository.findByStudentAndTerm", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ id: attendances.id })
        .from(attendances)
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .where(and(
          eq(attendances.student_id, studentId),
          eq(sessions.subject_id, subjectId),
          eq(sessions.sessionType, sessionType),
          eq(sessions.sessionNumber, sessionNumber),
        ))
        .limit(1);
      return rows.length > 0;
    });
  }

  findById(id: number): Promise<Result<Attendance | null>> {
    return repoTry("AttendanceBaseRepository.findById", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ attendance: attendances, student: STUDENT_SAFE_COLS, session: sessions, subject: subjects })
        .from(attendances)
        .innerJoin(students, eq(attendances.student_id, students.id))
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
        .where(eq(attendances.id, id)).limit(1);
      if (!rows[0]) return null;
      return buildAttendance(rows[0].attendance, rows[0].student, rows[0].session, rows[0].subject);
    });
  }

  deleteById(id: number): Promise<Result<void>> {
    return repoTry("AttendanceBaseRepository.deleteById", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.delete(attendances).where(eq(attendances.id, id));
      return;
    });
  }

  countByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<number>> {
    return repoTry("AttendanceBaseRepository.countByStudentAndSubject", MessageCode.INTERNAL_ERROR, async () => {
      // Distinct terms: attending two realizations of the same term counts once.
      const [{ total }] = await this.db.select({ total: sql<number>`count(distinct ${sessions.sessionType}, ${sessions.sessionNumber})`.mapWith(Number) })
        .from(attendances)
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .where(and(eq(attendances.student_id, studentId), eq(sessions.subject_id, subjectId)));
      return total;
    });
  }

  saveBulk(studentIds: number[], sessionId: number): Promise<Result<{ added: number[]; duplicates: number[] }>> {
    return repoTry("AttendanceBaseRepository.saveBulk", MessageCode.INTERNAL_ERROR, async () => {
      const ids = [...new Set(studentIds)];
      if (ids.length === 0) return { added: [], duplicates: [] };
      // The unique index remains the concurrency arbiter. Per-row insert status avoids
      // MySQL's changed-row-count ambiguity for multi-value upserts.
      return this.db.transaction(async (tx) => {
        const added: number[] = [];
        const duplicates: number[] = [];
        for (const studentId of ids) {
          try {
            await insertAndReturn(tx, attendances, { student_id: studentId, session_id: sessionId });
            added.push(studentId);
          } catch (error) {
            if (!isDuplicateAttendance(error)) throw error;
            duplicates.push(studentId);
          }
        }
        return { added, duplicates };
      });
    });
  }

  save(student: Student, session: Session): Promise<Result<Attendance>> {
    return repoTry("AttendanceBaseRepository.save", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, attendances, { student_id: student.id, session_id: session.id });
      const a = buildAttendance(row, student as Partial<typeof students.$inferSelect>, session as Partial<typeof sessions.$inferSelect>);
      return a;
    });
  }

  saveOrSkipDuplicate(student: Student, session: Session): Promise<Result<Attendance>> {
    return repoTry("AttendanceBaseRepository.saveOrSkipDuplicate", MessageCode.INTERNAL_ERROR, async () => {
      try {
        const row = await insertAndReturn(this.db, attendances, { student_id: student.id, session_id: session.id });
        return buildAttendance(row, student as Partial<typeof students.$inferSelect>, session as Partial<typeof sessions.$inferSelect>);
      } catch (error) {
        if (isDuplicateAttendance(error)) return ErrCode(MessageCode.ATTENDANCE_ALREADY_RECORDED);
        throw error;
      }
    });
  }

  // One bulk query for current+previous-year (raw `attendances`) totals across every enrolled
  // subject, plus one bulk query summing the `attendance_summaries` rollup (closed academic
  // years, see RETENTION.md) for the same student — never loops per-subject.
  findAllSubjectsSummaryForStudent(studentId: number): Promise<Result<AttendanceSubjectSummary[]>> {
    return repoTry("AttendanceBaseRepository.findAllSubjectsSummaryForStudent", MessageCode.INTERNAL_ERROR, async () => {
      const enrolledRows = await this.db
        .select({ subjectId: subjects.id, subjectName: subjects.name, subjectCode: subjects.code })
        .from(studentSubjects)
        .innerJoin(subjects, eq(studentSubjects.subject_id, subjects.id))
        .where(eq(studentSubjects.student_id, studentId));
      if (enrolledRows.length === 0) return [];

      const subjectIds = enrolledRows.map(r => r.subjectId);

      const [currentYearRows, sessionCountRows, summaryRows] = await Promise.all([
        this.db
          // Terms, not realizations: several assistants may hold the same (type, number) term.
          .select({ subjectId: sessions.subject_id, attended: sql<number>`count(distinct ${sessions.sessionType}, ${sessions.sessionNumber})` })
          .from(attendances)
          .innerJoin(sessions, eq(attendances.session_id, sessions.id))
          .where(and(eq(attendances.student_id, studentId), inArray(sessions.subject_id, subjectIds)))
          .groupBy(sessions.subject_id),
        this.db
          .select({ subjectId: sessions.subject_id, total: sql<number>`count(distinct ${sessions.sessionType}, ${sessions.sessionNumber})` })
          .from(sessions)
          .where(inArray(sessions.subject_id, subjectIds))
          .groupBy(sessions.subject_id),
        this.db
          .select({
            subjectId: attendanceSummaries.subject_id,
            attended: sql<number>`sum(${attendanceSummaries.attendedCount})`.mapWith(Number),
            total: sql<number>`sum(${attendanceSummaries.totalSessions})`.mapWith(Number),
          })
          .from(attendanceSummaries)
          .where(and(eq(attendanceSummaries.student_id, studentId), inArray(attendanceSummaries.subject_id, subjectIds)))
          .groupBy(attendanceSummaries.subject_id),
      ]);

      const currentAttendedBySubject = new Map(currentYearRows.map(r => [r.subjectId, r.attended]));
      const currentTotalBySubject = new Map(sessionCountRows.map(r => [r.subjectId, r.total]));
      const summaryBySubject = new Map(summaryRows.map(r => [r.subjectId, r]));

      const result: AttendanceSubjectSummary[] = enrolledRows.map(r => {
        const attendedCurrentYear = currentAttendedBySubject.get(r.subjectId) ?? 0;
        const totalSessionsCurrentYear = currentTotalBySubject.get(r.subjectId) ?? 0;
        const summary = summaryBySubject.get(r.subjectId);
        return {
          subjectId: r.subjectId,
          subjectName: r.subjectName,
          subjectCode: r.subjectCode,
          attendedCurrentYear,
          totalSessionsCurrentYear,
          attendedAllTime: attendedCurrentYear + (summary?.attended ?? 0),
          totalSessionsAllTime: totalSessionsCurrentYear + (summary?.total ?? 0),
        };
      });
      return result;
    });
  }
}
