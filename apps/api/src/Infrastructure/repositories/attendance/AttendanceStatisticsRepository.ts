import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { IAttendanceStatisticsRepository } from "../../../Domain/repositories/attendance/IAttendanceStatisticsRepository";
import { AttendanceStats, AttendanceMatrix, AttendanceMatrixRow } from "../../../Domain/dto/attendance/AttendanceStats";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Result, Ok, Err } from "../../../shared/result";
import { PageQuery, PageResult } from "../../../shared/pagination";
import { StudentStatsRow } from "../../../Domain/dto/attendance/StudentStatsRow";

export class AttendanceStatisticsRepository implements IAttendanceStatisticsRepository {
  constructor(private readonly db: Db) {}

  async getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    try {
      const totalStudents = await this.db.execute(
        sql`SELECT COUNT(*) FROM student_subjects WHERE subject_id = ${subjectId}`,
      );
      const totalSessions = await this.db.execute(
        sql`SELECT COUNT(*) FROM sessions WHERE subject_id = ${subjectId}`,
      );
      const totalAttendances = await this.db.execute(
        sql`SELECT COUNT(a.id) FROM attendances a INNER JOIN sessions s ON a.session_id = s.id WHERE s.subject_id = ${subjectId}`,
      );
      const perSession = await this.db.execute(
        sql`SELECT s.id AS "sessionId", s."sessionNumber", s."sessionType", COUNT(a.id) AS count
            FROM sessions s LEFT JOIN attendances a ON a.session_id = s.id
            WHERE s.subject_id = ${subjectId}
            GROUP BY s.id, s."sessionNumber", s."sessionType"
            ORDER BY s."sessionNumber" ASC`,
      );
      const perStudent = await this.db.execute(
        sql`SELECT st."firstName", st."lastName", st."indexNumber", st."smer", st."enrollmentYear",
                   COALESCE(COUNT(a.id),0)::text AS count
            FROM student_subjects ss
            JOIN students st ON st.id = ss.student_id
            LEFT JOIN sessions s ON s.subject_id = ss.subject_id
            LEFT JOIN attendances a ON a.student_id = st.id AND a.session_id = s.id
            WHERE ss.subject_id = ${subjectId}
            GROUP BY st.id, st."firstName", st."lastName", st."indexNumber", st."smer", st."enrollmentYear"
            ORDER BY st."indexNumber" ASC`,
      );
      return Ok({
        totalStudents: parseInt((totalStudents.rows[0] as any)?.count ?? "0"),
        totalSessions: parseInt((totalSessions.rows[0] as any)?.count ?? "0"),
        totalAttendances: parseInt((totalAttendances.rows[0] as any)?.count ?? "0"),
        perSession: perSession.rows as unknown as AttendanceStats["perSession"],
        perStudent: perStudent.rows as unknown as AttendanceStats["perStudent"],
      });
    } catch {
      return Err("Greška pri učitavanju statistika", StatusByCode[ErrorCode.INTERNAL]);
    }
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
          case "count":   return sql`att_count ${dir}`;
          case "ratio":   return sql`att_count ${dir}`;
          case "status": {
            // sort by absences ascending maps to status order Ispunio→Rizik→Nedovoljno
            const statusDir = sortDir === "asc" ? sql`ASC` : sql`DESC`;
            return sql`(${subjectId}::int - att_count) ${statusDir}`;
          }
          default:        return sql`st."indexNumber"::int ASC`;
        }
      })();

      const searchCond = search
        ? sql`AND (st."lastName" ILIKE ${"%" + search + "%"} OR st."firstName" ILIKE ${"%" + search + "%"} OR st."indexNumber"::text ILIKE ${"%" + search + "%"})`
        : sql``;

      const totalResult = await this.db.execute(
        sql`SELECT COUNT(*) AS cnt
            FROM student_subjects ss
            JOIN students st ON st.id = ss.student_id
            WHERE ss.subject_id = ${subjectId} ${searchCond}`,
      );
      const total = parseInt((totalResult.rows[0] as any)?.cnt ?? "0");

      const totalSessionsResult = await this.db.execute(
        sql`SELECT COUNT(*) FROM sessions WHERE subject_id = ${subjectId}`,
      );
      const totalSessions = parseInt((totalSessionsResult.rows[0] as any)?.count ?? "0");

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

      const data: StudentStatsRow[] = (rows.rows as any[]).map((r) => {
        const count = parseInt(r.att_count ?? "0");
        const absences = totalSessions - count;
        const ratio = totalSessions > 0 ? Math.round((count / totalSessions) * 100) : 0;
        let status: StudentStatsRow["status"];
        if (absences <= absenceThreshold) status = "Ispunio";
        else if (absences <= absenceThreshold + 2) status = "Rizik";
        else status = "Nedovoljno";

        return {
          firstName: r.firstName,
          lastName: r.lastName,
          indexNumber: String(r.indexNumber),
          smer: r.smer,
          enrollmentYear: r.enrollmentYear,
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
    } catch {
      return Err("Greška pri učitavanju statistika studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>> {
    try {
      const sessionsResult = await this.db.execute(
        sql`SELECT id, "sessionNumber" FROM sessions WHERE subject_id = ${subjectId} ORDER BY "sessionNumber" ASC`,
      );
      const sessionList = sessionsResult.rows as { id: number; sessionNumber: number }[];
      const sessionNumbers = sessionList.map(s => s.sessionNumber);

      const enrolled = await this.db.execute(
        sql`SELECT s.id AS "studentId", s."firstName", s."lastName", s."indexNumber", s."smer", s."enrollmentYear"
            FROM student_subjects ss JOIN students s ON s.id = ss.student_id
            WHERE ss.subject_id = ${subjectId} ORDER BY s."lastName" ASC, s."firstName" ASC`,
      );
      const raw = await this.db.execute(
        sql`SELECT a.student_id AS "studentId", a.session_id AS "sessionId"
            FROM attendances a INNER JOIN sessions s ON a.session_id = s.id
            WHERE s.subject_id = ${subjectId}`,
      );
      const attended = new Set<string>((raw.rows as any[]).map(r => `${r.studentId}-${r.sessionId}`));

      const rows = (enrolled.rows as any[]).map(st => {
        const sessionMap: Record<number, boolean> = {};
        let totalCount = 0;
        for (const sess of sessionList) {
          const present = attended.has(`${st.studentId}-${sess.id}`);
          sessionMap[sess.id] = present;
          if (present) totalCount++;
        }
        return {
          studentId: parseInt(st.studentId), firstName: st.firstName, lastName: st.lastName,
          indexNumber: st.indexNumber, smer: st.smer, enrollmentYear: st.enrollmentYear,
          sessions: sessionMap, totalCount,
        };
      });

      return Ok({ sessionNumbers, rows, totalSessions: sessionList.length, enrolledCount: enrolled.rows.length });
    } catch {
      return Err("Greška pri učitavanju matrice prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
