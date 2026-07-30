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

function toStringSafe(value: unknown): string {
  return value == null ? "" : String(value);
}

function toNumberSafe(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number.parseInt(String(value ?? "0"), 10);
  return Number.isFinite(parsed) ? parsed : 0;
}

export class AttendanceStatisticsRepository implements IAttendanceStatisticsRepository {
  constructor(private readonly db: Db) {}

  getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    return repoTry("AttendanceStatisticsRepository.getStatsBySubject", MessageCode.INTERNAL_ERROR, async () => {
      const [totals, perSession, perStudent] = await Promise.all([
        this.db.execute(
          sql`SELECT
                (SELECT COUNT(*)::int FROM student_subjects WHERE subject_id = ${subjectId}) AS students,
                (SELECT COUNT(*)::int FROM sessions         WHERE subject_id = ${subjectId}) AS sessions,
                (SELECT COUNT(a.id)::int FROM attendances a
                   INNER JOIN sessions s ON a.session_id = s.id
                   WHERE s.subject_id = ${subjectId})                                        AS attendances`,
        ),
        this.db.execute(
          sql`SELECT s.id AS "sessionId", s."sessionNumber", s."sessionType", COUNT(a.id)::int AS count
              FROM sessions s LEFT JOIN attendances a ON a.session_id = s.id
              WHERE s.subject_id = ${subjectId}
              GROUP BY s.id, s."sessionNumber", s."sessionType"
              ORDER BY s."sessionNumber" ASC`,
        ),
        this.db.execute(
          sql`SELECT st."firstName", st."lastName", st."indexNumber", st."smer", st."enrollmentYear",
                     COALESCE(COUNT(a.id),0)::text AS count
              FROM student_subjects ss
              JOIN students st ON st.id = ss.student_id
              LEFT JOIN sessions s ON s.subject_id = ss.subject_id
              LEFT JOIN attendances a ON a.student_id = st.id AND a.session_id = s.id
              WHERE ss.subject_id = ${subjectId}
              GROUP BY st.id, st."firstName", st."lastName", st."indexNumber", st."smer", st."enrollmentYear"
              ORDER BY st."indexNumber" ASC`,
        ),
      ]);
      const t = totals.rows[0] as { students: number; sessions: number; attendances: number } | undefined;
      const perSessionRows = (perSession.rows as Array<Record<string, unknown>>).map(r => ({
        sessionId: toStringSafe(r.sessionId),
        sessionNumber: toStringSafe(r.sessionNumber),
        sessionType: toStringSafe(r.sessionType),
        count: toStringSafe(r.count),
      }));
      const perStudentRows = (perStudent.rows as Array<Record<string, unknown>>).map(r => ({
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
          case "student": return sql`st."lastName" ${dir}, st."firstName" ${dir}`;
          case "index":   return sql`st."indexNumber"::int ${dir}, st."smer" ASC`;
          case "count":
          case "ratio":   return sql`att_count ${dir}`;
          case "status": {
            // sort by absences ascending maps to status order Ispunio→Rizik→Nedovoljno
            const statusDir = sortDir === "asc" ? sql`ASC` : sql`DESC`;
            return sql`((SELECT COUNT(*)::int FROM sessions WHERE subject_id = ${subjectId}) - att_count) ${statusDir}`;
          }
          default:        return sql`st."indexNumber"::int ASC`;
        }
      })();

      const searchCond = search
        ? sql`AND (st."lastName" ILIKE ${"%" + search + "%"} OR st."firstName" ILIKE ${"%" + search + "%"} OR st."indexNumber"::text ILIKE ${"%" + search + "%"})`
        : sql``;

      const metaResult = await this.db.execute(
        sql`SELECT
              (SELECT COUNT(*) FROM student_subjects ss
               JOIN students st ON st.id = ss.student_id
               WHERE ss.subject_id = ${subjectId} ${searchCond}) AS cnt,
              (SELECT COUNT(*) FROM sessions WHERE subject_id = ${subjectId})  AS sessions`,
      );
      const meta = metaResult.rows[0] as { cnt?: string; sessions?: string } | undefined;
      const total         = parseInt(meta?.cnt      ?? "0");
      const totalSessions = parseInt(meta?.sessions ?? "0");

      const offset = (query.page - 1) * query.limit;
      const rows = await this.db.execute(
        sql`SELECT st."firstName", st."lastName", st."indexNumber", st."smer", st."enrollmentYear",
                   COALESCE(COUNT(a.id), 0) AS att_count
            FROM student_subjects ss
            JOIN students st ON st.id = ss.student_id
            LEFT JOIN sessions s ON s.subject_id = ss.subject_id
            LEFT JOIN attendances a ON a.student_id = st.id AND a.session_id = s.id
            WHERE ss.subject_id = ${subjectId} ${searchCond}
            GROUP BY st.id, st."firstName", st."lastName", st."indexNumber", st."smer", st."enrollmentYear"
            ORDER BY ${orderExpr}
            LIMIT ${query.limit} OFFSET ${offset}`,
      );

      const data: StudentStatsRow[] = (rows.rows as Array<Record<string, unknown>>).map((r) => {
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
      // Single query: aggregate attendance per student as a JSON map {sessionId: true},
      // and fetch session list in a lateral subquery — avoids 3 round-trips + JS set-building.
      const [sessionResult, matrixResult] = await Promise.all([
        this.db.execute(
          sql`SELECT id, "sessionNumber" FROM sessions WHERE subject_id = ${subjectId} ORDER BY "sessionNumber" ASC`,
        ),
        this.db.execute(
          sql`SELECT
                st.id                                                   AS "studentId",
                st."firstName", st."lastName", st."indexNumber",
                st."smer", st."enrollmentYear",
                COALESCE(
                  json_object_agg(s.id::text, TRUE) FILTER (WHERE a.id IS NOT NULL),
                  '{}'::json
                )                                                       AS sessions,
                COUNT(a.id)::int                                        AS "totalCount"
              FROM student_subjects ss
              JOIN students st ON st.id = ss.student_id
              LEFT JOIN sessions s  ON s.subject_id = ${subjectId}
              LEFT JOIN attendances a ON a.student_id = st.id AND a.session_id = s.id
              WHERE ss.subject_id = ${subjectId}
              GROUP BY st.id, st."firstName", st."lastName", st."indexNumber", st."smer", st."enrollmentYear"
              ORDER BY st."lastName" ASC, st."firstName" ASC`,
        ),
      ]);

      const sessionList = sessionResult.rows as { id: number; sessionNumber: number }[];
      const sessionNumbers = sessionList.map(s => s.sessionNumber);

      const rows = (matrixResult.rows as Array<Record<string, unknown>>).map(r => ({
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
