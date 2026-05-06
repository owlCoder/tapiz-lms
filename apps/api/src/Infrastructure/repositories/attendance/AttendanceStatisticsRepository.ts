import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { IAttendanceStatisticsRepository } from "../../../Domain/repositories/attendance/IAttendanceStatisticsRepository";
import { AttendanceStats, AttendanceMatrix, AttendanceMatrixRow } from "../../../Domain/dto/attendance/AttendanceStats";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { Result, Ok, Err } from "../../../core/Result";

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
