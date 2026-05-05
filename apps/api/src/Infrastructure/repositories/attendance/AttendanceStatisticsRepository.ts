import { Repository, DataSource } from "typeorm";
import { StatusByCode, ErrorCode } from "../../../core/ErrorCode";
import { Err, Ok, Result } from "../../../core/Result";
import { AttendanceStats, AttendanceMatrix } from "../../../Domain/dto/attendance/AttendanceStats";
import { Attendance } from "../../../Domain/models/Attendance";
import { Session } from "../../../Domain/models/Session";
import { IAttendanceStatisticsRepository } from "../../../Domain/repositories/attendance/IAttendanceStatisticsRepository";

export class AttendanceStatisticsRepository implements IAttendanceStatisticsRepository {
  private readonly repo: Repository<Attendance>;
  private readonly sessionRepo: Repository<Session>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(Attendance);
    this.sessionRepo = dataSource.getRepository(Session);
  }

  async getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    try {
      const totalStudents = await this.repo.manager.query(
        `SELECT COUNT(*) FROM student_subjects WHERE subject_id = $1`, [subjectId],
      );
      const totalSessions = await this.sessionRepo.count({ where: { subject: { id: subjectId } } });
      const totalAttendances = await this.repo.createQueryBuilder("a")
        .innerJoin("a.session", "session")
        .where("session.subject_id = :subjectId", { subjectId })
        .getCount();
      const perSession = await this.repo.createQueryBuilder("a")
        .select("s.id", "sessionId")
        .addSelect("s.sessionNumber", "sessionNumber")
        .addSelect("s.sessionType", "sessionType")
        .addSelect("COUNT(a.id)", "count")
        .innerJoin("a.session", "s")
        .where("s.subject_id = :subjectId", { subjectId })
        .groupBy("s.id, s.sessionNumber, s.sessionType")
        .orderBy("s.sessionNumber", "ASC")
        .getRawMany();
      const perStudent = await this.repo.manager.query(
        `SELECT st."firstName", st."lastName", st."indexNumber", st."smer", st."enrollmentYear",
                COALESCE(COUNT(a.id),0)::text AS count
         FROM student_subjects ss
         JOIN students st ON st.id = ss.student_id
         LEFT JOIN sessions s ON s.subject_id = ss.subject_id
         LEFT JOIN attendances a ON a.student_id = st.id AND a.session_id = s.id
         WHERE ss.subject_id = $1
         GROUP BY st.id, st."firstName", st."lastName", st."indexNumber", st."smer", st."enrollmentYear"
         ORDER BY st."indexNumber" ASC`,
        [subjectId],
      );
      return Ok({ totalStudents, totalSessions, totalAttendances, perSession, perStudent });
    } catch {
      return Err("Greška pri učitavanju statistika", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>> {
    try {
      const sessions = await this.sessionRepo.find({
        where: { subject: { id: subjectId } },
        order: { sessionNumber: "ASC" },
      });
      const sessionNumbers = sessions.map((s) => s.sessionNumber);

      interface EnrolledRow { studentId: string; firstName: string; lastName: string; indexNumber: string; smer: string; enrollmentYear: string }
      interface AttendedRow { studentId: string; sessionId: string }

      const enrolled = await this.repo.manager.query<EnrolledRow[]>(
        `SELECT s.id as "studentId", s."firstName", s."lastName", s."indexNumber", s."smer", s."enrollmentYear"
         FROM student_subjects ss
         JOIN students s ON s.id = ss.student_id
         WHERE ss.subject_id = $1
         ORDER BY s."lastName" ASC, s."firstName" ASC`,
        [subjectId],
      );

      const raw = await this.repo
        .createQueryBuilder("a")
        .select("a.student_id", "studentId")
        .addSelect("s.id", "sessionId")
        .innerJoin("a.session", "s")
        .where("s.subject_id = :subjectId", { subjectId })
        .getRawMany<AttendedRow>();

      const attended = new Set<string>(raw.map((r) => `${r.studentId}-${r.sessionId}`));

      const rows = enrolled.map((st) => {
        const sessionMap: Record<number, boolean> = {};
        let totalCount = 0;
        sessions.forEach((sess) => {
          const present = attended.has(`${st.studentId}-${sess.id}`);
          sessionMap[sess.id] = present;  // KEY: use sess.id (not sessionNumber) so frontend filter by sessionId works
          if (present) totalCount++;
        });
        return {
          studentId: parseInt(st.studentId),
          firstName: st.firstName,
          lastName: st.lastName,
          indexNumber: st.indexNumber,
          smer: st.smer,
          enrollmentYear: st.enrollmentYear,
          sessions: sessionMap,
          totalCount,
        };
      });

      return Ok({ sessionNumbers, rows, totalSessions: sessions.length, enrolledCount: enrolled.length });
    } catch {
      return Err("Greška pri učitavanju matrice prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}