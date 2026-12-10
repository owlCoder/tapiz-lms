import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { IAttendanceStatisticsRepository } from "../../../Domain/repositories/attendance/IAttendanceStatisticsRepository";
import { AttendanceStats, AttendanceMatrix } from "../../../Domain/dto/attendance/AttendanceStats";
import { MessageCode } from "../../../shared/errorCode";
import { Result, Ok, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { StudentStatsRow } from "../../../Domain/dto/attendance/StudentStatsRow";
import { repoTry } from "../repoTry";
import { mysqlRows } from "../shared/mysqlWrites";

function toStringSafe(value: unknown): string {
  return value == null ? "" : String(value);
}

/** Per student: the number of distinct terms of the subject they attended in any realization. */
function presentTermsByStudent(subjectId: number) {
  return sql`SELECT a.student_id, COUNT(DISTINCT s.sessionType, s.sessionNumber) AS terms
             FROM attendances a JOIN sessions s ON s.id = a.session_id
             WHERE s.subject_id = ${subjectId}
             GROUP BY a.student_id`;
}

function toNumberSafe(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number.parseInt(String(value ?? "0"), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

/*
 * A term ("Termin #3, Računarske vežbe") is identified by (sessionType, sessionNumber). Each
 * `sessions` row is one realization of it: one assistant on one day. Several assistants can hold
 * the same term for their groups, so totals count distinct terms and a student is present for a
 * term when they attended any of its realizations. A term is represented by its first session id.
 */
export class AttendanceStatisticsRepository implements IAttendanceStatisticsRepository {
  constructor(private readonly db: Db) {}

  getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    return repoTry("AttendanceStatisticsRepository.getStatsBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const [totals, perSession, perStudent] = await Promise.all([
        this.db.execute(
          sql`SELECT
                (SELECT COUNT(*) FROM student_subjects WHERE subject_id = ${subjectId}) AS students,
                (SELECT COUNT(DISTINCT sessionType, sessionNumber) FROM sessions WHERE subject_id = ${subjectId}) AS sessions,
                (SELECT COUNT(DISTINCT a.student_id, s.sessionType, s.sessionNumber) FROM attendances a
                   INNER JOIN sessions s ON a.session_id = s.id
                   WHERE s.subject_id = ${subjectId})                                        AS attendances`,
        ),
        this.db.execute(
          sql`SELECT MIN(s.id) AS sessionId, s.sessionNumber, s.sessionType, COUNT(DISTINCT a.student_id) AS count
              FROM sessions s LEFT JOIN attendances a ON a.session_id = s.id
              WHERE s.subject_id = ${subjectId}
              GROUP BY s.sessionType, s.sessionNumber
              ORDER BY s.sessionNumber ASC, MIN(s.id) ASC`,
        ),
        this.db.execute(
          sql`SELECT st.firstName, st.lastName, st.indexNumber, st.smer, st.enrollmentYear,
                     CAST(COALESCE(p.terms, 0) AS CHAR) AS count
              FROM student_subjects ss
              JOIN students st ON st.id = ss.student_id
              LEFT JOIN (${presentTermsByStudent(subjectId)}) p ON p.student_id = st.id
              WHERE ss.subject_id = ${subjectId}
              ORDER BY st.indexNumber ASC`,
        ),
      ]);
      const t = mysqlRows<{ students: number; sessions: number; attendances: number }>(totals)[0];
      const perSessionRows = mysqlRows<Record<string, unknown>>(perSession).map(r => ({
        sessionId: toStringSafe(r.sessionId),
        sessionNumber: toStringSafe(r.sessionNumber),
        sessionType: toStringSafe(r.sessionType),
        count: toStringSafe(r.count),
      }));
      const perStudentRows = mysqlRows<Record<string, unknown>>(perStudent).map(r => ({
        firstName: toStringSafe(r.firstName),
        lastName: toStringSafe(r.lastName),
        indexNumber: toStringSafe(r.indexNumber),
        smer: toStringSafe(r.smer),
        enrollmentYear: toStringSafe(r.enrollmentYear),
        count: toStringSafe(r.count),
      }));

      return {
        totalStudents:    t?.students    ?? 0,
        totalSessions:    t?.sessions    ?? 0,
        totalAttendances: t?.attendances ?? 0,
        perSession: perSessionRows,
        perStudent: perStudentRows,
      };
    });
  }

  async getStudentStatsPaged(
    subjectId: number,
    query: PageQuery,
    search: string | undefined,
    sortKey: string,
    sortDir: "asc" | "desc",
    absenceThreshold: number,
  ): Promise<Result<PageResult<StudentStatsRow>>> {
    try {
      const orderExpr = (() => {
        const dir = sortDir === "desc" ? sql`DESC` : sql`ASC`;
        switch (sortKey) {
          case "student": return sql`st.lastName ${dir}, st.firstName ${dir}`;
          case "index":   return sql`CAST(st.indexNumber AS UNSIGNED) ${dir}, st.smer ASC`;
          case "count":
          case "ratio":   return sql`att_count ${dir}`;
          case "status": {
            // sort by absences ascending maps to status order Ispunio→Rizik→Nedovoljno
            const statusDir = sortDir === "asc" ? sql`ASC` : sql`DESC`;
            return sql`((SELECT COUNT(DISTINCT sessionType, sessionNumber) FROM sessions WHERE subject_id = ${subjectId}) - att_count) ${statusDir}`;
          }
          default:        return sql`CAST(st.indexNumber AS UNSIGNED) ASC`;
        }
      })();

      const searchCond = search
        ? sql`AND (LOWER(st.lastName) LIKE LOWER(${"%" + search + "%"}) OR LOWER(st.firstName) LIKE LOWER(${"%" + search + "%"}) OR CAST(st.indexNumber AS CHAR) LIKE ${"%" + search + "%"})`
        : sql``;

      const metaResult = await this.db.execute(
        sql`SELECT
              (SELECT COUNT(*) FROM student_subjects ss
               JOIN students st ON st.id = ss.student_id
               WHERE ss.subject_id = ${subjectId} ${searchCond}) AS cnt,
              (SELECT COUNT(DISTINCT sessionType, sessionNumber) FROM sessions WHERE subject_id = ${subjectId}) AS sessions`,
      );
      const meta = mysqlRows<{ cnt?: string; sessions?: string }>(metaResult)[0];
      const total         = parseInt(meta?.cnt      ?? "0");
      const totalSessions = parseInt(meta?.sessions ?? "0");

      const offset = (query.page - 1) * query.limit;
      const rows = await this.db.execute(
            sql`SELECT st.firstName, st.lastName, st.indexNumber, st.smer, st.enrollmentYear,
                   COALESCE(p.terms, 0) AS att_count
            FROM student_subjects ss
            JOIN students st ON st.id = ss.student_id
            LEFT JOIN (${presentTermsByStudent(subjectId)}) p ON p.student_id = st.id
            WHERE ss.subject_id = ${subjectId} ${searchCond}
            ORDER BY ${orderExpr}, st.id ASC
            LIMIT ${query.limit} OFFSET ${offset}`,
      );

      const data: StudentStatsRow[] = mysqlRows<Record<string, unknown>>(rows).map((r) => {
        const count = toNumberSafe(r.att_count);
        const absences = totalSessions - count;
        const ratio = totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0;
        let status: StudentStatsRow["status"];
        if (absences <= absenceThreshold) status = "Ispunio";
        else if (absences <= absenceThreshold + 2) status = "Rizik";
        else status = "Nedovoljno";

        return {
          firstName: toStringSafe(r.firstName),
          lastName: toStringSafe(r.lastName),
          indexNumber: toStringSafe(r.indexNumber),
          smer: toStringSafe(r.smer),
          enrollmentYear: toStringSafe(r.enrollmentYear),
          count,
          absences,
          ratio,
          status,
        };
      });

      return Ok({
        data,
        total,
        page: query.page,
        limit: query.limit,
        totalPages: Math.ceil(total / query.limit),
      });
    } catch (e) {
      getAppLogger().error("[AttendanceStatisticsRepository.getStudentStatsPaged]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>> {
    return repoTry("AttendanceStatisticsRepository.getMatrixBySubject", MessageCode.INTERNAL_ERROR, async () => {
      // One column per term, keyed by its first session id; a student's map marks the terms they
      // attended in any realization.
      const [sessionResult, matrixResult] = await Promise.all([
        this.db.execute(
          sql`SELECT MIN(id) AS id, sessionNumber FROM sessions WHERE subject_id = ${subjectId}
              GROUP BY sessionType, sessionNumber ORDER BY sessionNumber ASC, MIN(id) ASC`,
        ),
        this.db.execute(
          sql`SELECT st.id AS studentId, st.firstName, st.lastName, st.indexNumber,
                     st.smer, st.enrollmentYear, COALESCE(att.sessions, JSON_OBJECT()) AS sessions,
                     COALESCE(att.totalCount, 0) AS totalCount
              FROM student_subjects ss
              JOIN students st ON st.id = ss.student_id
              LEFT JOIN (
                SELECT pt.student_id, JSON_OBJECTAGG(pt.termId, TRUE) AS sessions, COUNT(*) AS totalCount
                FROM (
                  SELECT DISTINCT a.student_id, t.termId
                  FROM attendances a
                  JOIN sessions s ON s.id = a.session_id
                  JOIN (SELECT sessionType, sessionNumber, MIN(id) AS termId FROM sessions
                        WHERE subject_id = ${subjectId} GROUP BY sessionType, sessionNumber) t
                    ON t.sessionType = s.sessionType AND t.sessionNumber = s.sessionNumber
                  WHERE s.subject_id = ${subjectId}
                ) pt
                GROUP BY pt.student_id
              ) att ON att.student_id = st.id
              WHERE ss.subject_id = ${subjectId}
              ORDER BY st.lastName ASC, st.firstName ASC`,
        ),
      ]);

      const sessionList = mysqlRows<{ id: number; sessionNumber: number }>(sessionResult);
      const sessionNumbers = sessionList.map(s => s.sessionNumber);

      const rows = mysqlRows<Record<string, unknown>>(matrixResult).map(r => ({
        studentId:      toNumberSafe(r.studentId),
        firstName:      toStringSafe(r.firstName),
        lastName:       toStringSafe(r.lastName),
        indexNumber:    toStringSafe(r.indexNumber),
        smer:           toStringSafe(r.smer),
        enrollmentYear: toStringSafe(r.enrollmentYear),
        // DB returns string keys; convert to numeric
        sessions: Object.fromEntries(
          Object.entries((r.sessions as Record<string, boolean> | null) ?? {}).map(([k, v]) => [toNumberSafe(k), Boolean(v)]),
        ) as Record<number, boolean>,
        totalCount: toNumberSafe(r.totalCount),
      }));

      return { sessionNumbers, rows, totalSessions: sessionList.length, enrolledCount: rows.length };
    });
  }
}
