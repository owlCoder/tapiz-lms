import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import type { IReportQueryRepository } from "../../../Domain/repositories/report/IReportQueryRepository";
import type { SessionRow, EnrolledRow } from "../../../Domain/dto/reports/ReportInternalDto";
import { mysqlDate } from "../shared/mysqlDates";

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
    const [rows] = await this.db.execute(
      // One row per term (type + number), whichever assistants held its realizations.
      sql`SELECT MIN(se.id) AS sessionId,
                 se.sessionNumber AS sessionNumber,
                 se.sessionType AS sessionType,
                 MIN(se.createdAt) AS sessionCreatedAt,
                 COUNT(DISTINCT a.student_id) AS attendanceCount
          FROM sessions se
          LEFT JOIN attendances a ON a.session_id = se.id
          WHERE se.subject_id = ${subjectId}
          GROUP BY se.sessionType, se.sessionNumber
          ORDER BY se.sessionNumber ASC, MIN(se.id) ASC`,
    );
    return (rows as unknown as Array<Record<string, unknown>>).map((r) => ({
      sessionId: asString(r.sessionId),
      sessionNumber: asNumber(r.sessionNumber),
      sessionType: asString(r.sessionType),
      sessionCreatedAt: mysqlDate(asString(r.sessionCreatedAt)),
      attendanceCount: asNumber(r.attendanceCount),
    }));
  }

  async getEnrolledRows(subjectId: number): Promise<EnrolledRow[]> {
    const [rows] = await this.db.execute(
      sql`SELECT st.id AS studentId,
                 st.firstName AS firstName,
                 st.lastName AS lastName,
                 st.indexNumber AS indexNumber,
                 st.smer,
                 st.enrollmentYear AS enrollmentYear,
                 COUNT(DISTINCT se.sessionType, se.sessionNumber) AS attended
          FROM student_subjects ss
          JOIN students st ON st.id = ss.student_id
          -- Nested join, not a subquery in ON: TiDB rejects the latter.
          LEFT JOIN (attendances a INNER JOIN sessions se ON se.id = a.session_id)
            ON  a.student_id = st.id
            AND se.subject_id = ${subjectId}
          WHERE ss.subject_id = ${subjectId}
          GROUP BY st.id, st.firstName, st.lastName,
                   st.indexNumber, st.smer, st.enrollmentYear
          ORDER BY attended ASC, st.lastName ASC, st.firstName ASC, st.id ASC`,
    );
    return (rows as unknown as Array<Record<string, unknown>>).map((r) => ({
      studentId: asNumber(r.studentId),
      firstName: asString(r.firstName),
      lastName: asString(r.lastName),
      indexNumber: asNumber(r.indexNumber),
      smer: asString(r.smer),
      enrollmentYear: asNumber(r.enrollmentYear),
      attended: asNumber(r.attended),
    }));
  }

  async getSessionRowsBatch(subjectIds: number[]): Promise<Map<number, SessionRow[]>> {
    if (subjectIds.length === 0) return new Map();
    const idList = sql.join(subjectIds.map(id => sql`${id}`), sql`, `);
    const [rows] = await this.db.execute(
      sql`SELECT se.subject_id AS subjectId,
                 MIN(se.id) AS sessionId,
                 se.sessionNumber AS sessionNumber,
                 se.sessionType AS sessionType,
                 MIN(se.createdAt) AS sessionCreatedAt,
                 COUNT(DISTINCT a.student_id) AS attendanceCount
          FROM sessions se
          LEFT JOIN attendances a ON a.session_id = se.id
          WHERE se.subject_id IN (${idList})
          GROUP BY se.subject_id, se.sessionType, se.sessionNumber
          ORDER BY se.sessionNumber ASC, MIN(se.id) ASC`,
    );
    const map = new Map<number, SessionRow[]>();
    for (const r of rows as unknown as Array<Record<string, unknown>>) {
      const sid = asNumber(r.subjectId);
      let arr = map.get(sid);
      if (!arr) { arr = []; map.set(sid, arr); }
      arr.push({
        sessionId: asString(r.sessionId),
        sessionNumber: asNumber(r.sessionNumber),
        sessionType: asString(r.sessionType),
        sessionCreatedAt: mysqlDate(asString(r.sessionCreatedAt)),
        attendanceCount: asNumber(r.attendanceCount),
      });
    }
    return map;
  }

  async getEnrolledRowsBatch(subjectIds: number[]): Promise<Map<number, EnrolledRow[]>> {
    if (subjectIds.length === 0) return new Map();
    const idList = sql.join(subjectIds.map(id => sql`${id}`), sql`, `);
    const [rows] = await this.db.execute(
      sql`SELECT ss.subject_id AS subjectId,
                 st.id AS studentId,
                 st.firstName AS firstName,
                 st.lastName AS lastName,
                 st.indexNumber AS indexNumber,
                 st.smer,
                 st.enrollmentYear AS enrollmentYear,
                 COUNT(DISTINCT se.sessionType, se.sessionNumber) AS attended
          FROM student_subjects ss
          JOIN students st ON st.id = ss.student_id
          -- Nested join, not a subquery in ON: TiDB rejects the latter.
          LEFT JOIN (attendances a INNER JOIN sessions se ON se.id = a.session_id)
            ON  a.student_id = st.id
            AND se.subject_id = ss.subject_id
          WHERE ss.subject_id IN (${idList})
          GROUP BY ss.subject_id, st.id, st.firstName, st.lastName,
                   st.indexNumber, st.smer, st.enrollmentYear
          ORDER BY attended ASC, st.lastName ASC, st.firstName ASC, st.id ASC`,
    );
    const map = new Map<number, EnrolledRow[]>();
    for (const r of rows as unknown as Array<Record<string, unknown>>) {
      const sid = asNumber(r.subjectId);
      let arr = map.get(sid);
      if (!arr) { arr = []; map.set(sid, arr); }
      arr.push({
        studentId: asNumber(r.studentId),
        firstName: asString(r.firstName),
        lastName: asString(r.lastName),
        indexNumber: asNumber(r.indexNumber),
        smer: asString(r.smer),
        enrollmentYear: asNumber(r.enrollmentYear),
        attended: asNumber(r.attended),
      });
    }
    return map;
  }
}
