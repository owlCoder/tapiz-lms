import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import type { IReportQueryRepository } from "../../../Domain/repositories/report/IReportQueryRepository";
import type { SessionRow, EnrolledRow } from "../../../Domain/dto/reports/ReportInternalDto";

function asString(v: unknown): string {
  return v == null ? "" : String(v);
}

function asNumber(v: unknown): number {
  if (typeof v === "number") return v;
  const n = Number.parseInt(String(v ?? "0"), 10);
  return Number.isFinite(n) ? n : 0;
}

export class AttendanceQueryService implements IReportQueryRepository {
  constructor(private readonly db: Db) {}

  async getSessionRows(subjectId: number): Promise<SessionRow[]> {
    const result = await this.db.execute(
      sql`SELECT se.id AS "sessionId",
                 se."sessionNumber",
                 se."sessionType",
                 se."createdAt" AS "sessionCreatedAt",
                 COUNT(a.id)::int AS "attendanceCount"
          FROM sessions se
          LEFT JOIN attendances a ON a.session_id = se.id
          WHERE se.subject_id = ${subjectId}
          GROUP BY se.id, se."sessionNumber", se."sessionType", se."createdAt"
          ORDER BY se."sessionNumber" ASC`,
    );
    return (result.rows as Array<Record<string, unknown>>).map((r) => ({
      sessionId: asString(r.sessionId),
      sessionNumber: asNumber(r.sessionNumber),
      sessionType: asString(r.sessionType),
      sessionCreatedAt: new Date(asString(r.sessionCreatedAt)),
      attendanceCount: asNumber(r.attendanceCount),
    }));
  }

  async getEnrolledRows(subjectId: number): Promise<EnrolledRow[]> {
    const result = await this.db.execute(
      sql`SELECT st.id AS "studentId",
                 st."firstName",
                 st."lastName",
                 st."indexNumber",
                 st."smer",
                 st."enrollmentYear",
                 COUNT(a.id)::int AS "attended"
          FROM student_subjects ss
          JOIN students st ON st.id = ss.student_id
          LEFT JOIN attendances a
            ON  a.student_id = st.id
            AND a.session_id IN (SELECT id FROM sessions WHERE subject_id = ${subjectId})
          WHERE ss.subject_id = ${subjectId}
          GROUP BY st.id, st."firstName", st."lastName",
                   st."indexNumber", st."smer", st."enrollmentYear"
          ORDER BY COUNT(a.id) ASC`,
    );
    return (result.rows as Array<Record<string, unknown>>).map((r) => ({
      studentId: asString(r.studentId),
      firstName: asString(r.firstName),
      lastName: asString(r.lastName),
      indexNumber: asString(r.indexNumber),
      smer: asString(r.smer),
      enrollmentYear: asString(r.enrollmentYear),
      attended: asNumber(r.attended),
    }));
  }

  async getSessionRowsBatch(subjectIds: number[]): Promise<Map<number, SessionRow[]>> {
    if (subjectIds.length === 0) return new Map();
    const idList = sql.join(subjectIds.map(id => sql`${id}`), sql`, `);
    const result = await this.db.execute(
      sql`SELECT se.subject_id AS "subjectId",
                 se.id AS "sessionId",
                 se."sessionNumber",
                 se."sessionType",
                 se."createdAt" AS "sessionCreatedAt",
                 COUNT(a.id)::int AS "attendanceCount"
          FROM sessions se
          LEFT JOIN attendances a ON a.session_id = se.id
          WHERE se.subject_id IN (${idList})
          GROUP BY se.subject_id, se.id, se."sessionNumber", se."sessionType", se."createdAt"
          ORDER BY se."sessionNumber" ASC`,
    );
    const map = new Map<number, SessionRow[]>();
    for (const r of result.rows as Array<Record<string, unknown>>) {
      const sid = asNumber(r.subjectId);
      let arr = map.get(sid);
      if (!arr) { arr = []; map.set(sid, arr); }
      arr.push({
        sessionId: asString(r.sessionId),
        sessionNumber: asNumber(r.sessionNumber),
        sessionType: asString(r.sessionType),
        sessionCreatedAt: new Date(asString(r.sessionCreatedAt)),
        attendanceCount: asNumber(r.attendanceCount),
      });
    }
    return map;
  }

  async getEnrolledRowsBatch(subjectIds: number[]): Promise<Map<number, EnrolledRow[]>> {
    if (subjectIds.length === 0) return new Map();
    const idList = sql.join(subjectIds.map(id => sql`${id}`), sql`, `);
    const result = await this.db.execute(
      sql`SELECT ss.subject_id AS "subjectId",
                 st.id AS "studentId",
                 st."firstName",
                 st."lastName",
                 st."indexNumber",
                 st."smer",
                 st."enrollmentYear",
                 COUNT(a.id)::int AS "attended"
          FROM student_subjects ss
          JOIN students st ON st.id = ss.student_id
          LEFT JOIN attendances a
            ON  a.student_id = st.id
            AND a.session_id IN (SELECT id FROM sessions WHERE subject_id = ss.subject_id)
          WHERE ss.subject_id IN (${idList})
          GROUP BY ss.subject_id, st.id, st."firstName", st."lastName",
                   st."indexNumber", st."smer", st."enrollmentYear"
          ORDER BY COUNT(a.id) ASC`,
    );
    const map = new Map<number, EnrolledRow[]>();
    for (const r of result.rows as Array<Record<string, unknown>>) {
      const sid = asNumber(r.subjectId);
      let arr = map.get(sid);
      if (!arr) { arr = []; map.set(sid, arr); }
      arr.push({
        studentId: asString(r.studentId),
        firstName: asString(r.firstName),
        lastName: asString(r.lastName),
        indexNumber: asString(r.indexNumber),
        smer: asString(r.smer),
        enrollmentYear: asString(r.enrollmentYear),
        attended: asNumber(r.attended),
      });
    }
    return map;
  }
}
