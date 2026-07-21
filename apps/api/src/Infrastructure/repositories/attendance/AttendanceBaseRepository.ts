import { eq, and, ne, desc, sql, inArray, count } from "drizzle-orm";
import type { Db } from "../../db/index";
import { attendances, attendanceSummaries, sessions, subjects, students, studentSubjects, assistants } from "../../db/schema";
import { Attendance } from "../../../Domain/models/Attendance";
import { Student } from "../../../Domain/models/Student";
import { Session } from "../../../Domain/models/Session";
import { Subject } from "../../../Domain/models/Subject";
import { Assistant } from "../../../Domain/models/Assistant";
import { IAttendanceBaseRepository } from "../../../Domain/repositories/attendance/IAttendanceBaseRepository";
import type { AttendanceSubjectSummary } from "../../../Domain/dto/attendance/AttendanceSubjectSummary";
import { SessionType } from "../../../Domain/types";
import { ErrorCode, StatusByCode, MessageCode } from "../../../shared/errorCode";
import { Result, Ok, Err, ErrCode } from "../../../shared/result";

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

  async findByStudentAndSubject(studentId: number, subjectId: number, limit = 500): Promise<Result<Attendance[]>> {
    try {
      const rows = await this.db
        .select({ attendance: attendances, session: sessions })
        .from(attendances)
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
        .where(and(eq(attendances.student_id, studentId), eq(subjects.id, subjectId)))
        .orderBy(desc(attendances.recordedAt))
        .limit(limit);
      return Ok(rows.map(r => buildAttendance(r.attendance, undefined, r.session)));
    } catch {
      return Err("Greška pri učitavanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findBySession(sessionId: number, assistantId: number): Promise<Result<Attendance[]>> {
    try {
      const rows = await this.db
        .select({ attendance: attendances, student: STUDENT_SAFE_COLS, session: sessions, assistant: assistants })
        .from(attendances)
        .innerJoin(students, eq(attendances.student_id, students.id))
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(and(
          eq(sessions.id, sessionId),
          eq(subjects.assistant_id, assistantId),
        ))
        .orderBy(desc(attendances.recordedAt));
      return Ok(rows.map(r => buildAttendance(r.attendance, r.student, r.session, undefined, r.assistant ?? undefined)));
    } catch {
      return Err("Greška pri učitavanju prisustva za termin", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllBySubject(subjectId: number, limit = 2000): Promise<Result<Attendance[]>> {
    try {
      const rows = await this.db
        .select({ attendance: attendances, student: STUDENT_SAFE_COLS, session: sessions, assistant: assistants })
        .from(attendances)
        .innerJoin(students, eq(attendances.student_id, students.id))
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
        .leftJoin(assistants, eq(sessions.assistant_id, assistants.id))
        .where(eq(subjects.id, subjectId))
        .orderBy(desc(attendances.recordedAt))
        .limit(limit);
      return Ok(rows.map(r => buildAttendance(r.attendance, r.student, r.session, undefined, r.assistant ?? undefined)));
    } catch {
      return Err("Greška pri učitavanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllBySubjectPaged(subjectId: number, page: number, limit: number): Promise<Result<{ rows: Attendance[]; total: number }>> {
    try {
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
          .orderBy(desc(attendances.recordedAt))
          .limit(limit)
          .offset(offset),
        this.db
          .select({ total: count() })
          .from(attendances)
          .innerJoin(sessions, eq(attendances.session_id, sessions.id))
          .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
          .where(condition),
      ]);

      return Ok({ rows: rows.map(r => buildAttendance(r.attendance, r.student, r.session, undefined, r.assistant ?? undefined)), total });
    } catch {
      return Err("Greška pri učitavanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByStudentAndSession(studentId: number, sessionId: number): Promise<Result<Attendance | null>> {
    try {
      const rows = await this.db.select().from(attendances)
        .where(and(eq(attendances.student_id, studentId), eq(attendances.session_id, sessionId))).limit(1);
      if (!rows[0]) return Ok(null);
      return Ok(buildAttendance(rows[0]));
    } catch {
      return Err("Greška pri proveri prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findConflictingAssistantAttendance(studentId: number, subjectId: number, sessionType: SessionType, excludeAssistantId: number): Promise<Result<boolean>> {
    try {
      const rows = await this.db
        .select({ id: attendances.id })
        .from(attendances)
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .where(and(
          eq(attendances.student_id, studentId),
          eq(sessions.subject_id, subjectId),
          eq(sessions.sessionType, sessionType),
          ne(sessions.assistant_id, excludeAssistantId),
        ))
        .limit(1);
      return Ok(rows.length > 0);
    } catch {
      return Err("Greška pri proveri prisustva kod drugog asistenta", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Attendance | null>> {
    try {
      const rows = await this.db
        .select({ attendance: attendances, student: STUDENT_SAFE_COLS, session: sessions, subject: subjects })
        .from(attendances)
        .innerJoin(students, eq(attendances.student_id, students.id))
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .innerJoin(subjects, eq(sessions.subject_id, subjects.id))
        .where(eq(attendances.id, id)).limit(1);
      if (!rows[0]) return Ok(null);
      return Ok(buildAttendance(rows[0].attendance, rows[0].student, rows[0].session, rows[0].subject));
    } catch {
      return Err("Greška pri učitavanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteById(id: number): Promise<Result<void>> {
    try {
      await this.db.delete(attendances).where(eq(attendances.id, id));
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<number>> {
    try {
      const [{ total }] = await this.db.select({ total: sql<number>`count(*)::int` })
        .from(attendances)
        .innerJoin(sessions, eq(attendances.session_id, sessions.id))
        .where(and(eq(attendances.student_id, studentId), eq(sessions.subject_id, subjectId)));
      return Ok(total);
    } catch {
      return Err("Greška pri brojanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async saveBulk(studentIds: number[], sessionId: number): Promise<Result<{ added: number[]; duplicates: number[] }>> {
    try {
      const existing = await this.db
        .select({ student_id: attendances.student_id })
        .from(attendances)
        .where(and(eq(attendances.session_id, sessionId), inArray(attendances.student_id, studentIds)));
      const duplicates = new Set(existing.map(r => r.student_id));
      const toInsert = studentIds.filter(id => !duplicates.has(id));
      if (toInsert.length > 0) {
        await this.db.insert(attendances).values(toInsert.map(id => ({ student_id: id, session_id: sessionId })));
      }
      return Ok({ added: toInsert, duplicates: [...duplicates] });
    } catch {
      return Err("Greška pri grupnom čuvanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(student: Student, session: Session): Promise<Result<Attendance>> {
    try {
      const [row] = await this.db.insert(attendances).values({ student_id: student.id, session_id: session.id }).returning();
      const a = buildAttendance(row, student as Partial<typeof students.$inferSelect>, session as Partial<typeof sessions.$inferSelect>);
      return Ok(a);
    } catch {
      return Err("Greška pri čuvanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async saveOrSkipDuplicate(student: Student, session: Session): Promise<Result<Attendance>> {
    try {
      const rows = await this.db
        .insert(attendances)
        .values({ student_id: student.id, session_id: session.id })
        .onConflictDoNothing()
        .returning();
      if (rows.length === 0) return ErrCode(MessageCode.ATTENDANCE_ALREADY_RECORDED);
      return Ok(buildAttendance(rows[0], student as Partial<typeof students.$inferSelect>, session as Partial<typeof sessions.$inferSelect>));
    } catch {
      return Err("Greška pri čuvanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  // One bulk query for current+previous-year (raw `attendances`) totals across every enrolled
  // subject, plus one bulk query summing the `attendance_summaries` rollup (closed academic
  // years, see RETENTION.md) for the same student — never loops per-subject.
  async findAllSubjectsSummaryForStudent(studentId: number): Promise<Result<AttendanceSubjectSummary[]>> {
    try {
      const enrolledRows = await this.db
        .select({ subjectId: subjects.id, subjectName: subjects.name, subjectCode: subjects.code })
        .from(studentSubjects)
        .innerJoin(subjects, eq(studentSubjects.subject_id, subjects.id))
        .where(eq(studentSubjects.student_id, studentId));
      if (enrolledRows.length === 0) return Ok([]);

      const subjectIds = enrolledRows.map(r => r.subjectId);

      const [currentYearRows, sessionCountRows, summaryRows] = await Promise.all([
        this.db
          .select({ subjectId: sessions.subject_id, attended: sql<number>`count(distinct ${attendances.id})::int` })
          .from(attendances)
          .innerJoin(sessions, eq(attendances.session_id, sessions.id))
          .where(and(eq(attendances.student_id, studentId), inArray(sessions.subject_id, subjectIds)))
          .groupBy(sessions.subject_id),
        this.db
          .select({ subjectId: sessions.subject_id, total: sql<number>`count(*)::int` })
          .from(sessions)
          .where(inArray(sessions.subject_id, subjectIds))
          .groupBy(sessions.subject_id),
        this.db
          .select({
            subjectId: attendanceSummaries.subject_id,
            attended: sql<number>`sum(${attendanceSummaries.attendedCount})::int`,
            total: sql<number>`sum(${attendanceSummaries.totalSessions})::int`,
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
      return Ok(result);
    } catch {
      return Err("Greška pri učitavanju zbirnog prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
