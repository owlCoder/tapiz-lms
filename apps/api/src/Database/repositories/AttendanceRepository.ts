import { DataSource, Repository } from "typeorm";
import { Attendance } from "../../entities/Attendance";
import { Student } from "../../entities/Student";
import { Session } from "../../entities/Session";
import { IAttendanceRepository } from "../../Domain/repositories/IAttendanceRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { AttendanceMatrix, AttendanceStats } from "../../Domain/dto/AttendanceStats";
import { Result, Ok, Err } from "../../core/Result";

export class AttendanceRepository implements IAttendanceRepository {
  private readonly repo: Repository<Attendance>;
  private readonly sessionRepo: Repository<Session>;

  constructor(dataSource: DataSource) {
    this.repo = dataSource.getRepository(Attendance);
    this.sessionRepo = dataSource.getRepository(Session);
  }

  async findByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<Attendance[]>> {
    try {
      const attendances = await this.repo
        .createQueryBuilder("a")
        .innerJoinAndSelect("a.session", "session")
        .innerJoin("session.subject", "subject")
        .where("a.student_id = :studentId", { studentId })
        .andWhere("subject.id = :subjectId", { subjectId })
        .orderBy("a.recordedAt", "DESC")
        .getMany();
      return Ok(attendances);
    } catch {
      return Err("Greška pri učitavanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findAllBySubject(subjectId: number): Promise<Result<Attendance[]>> {
    try {
      const attendances = await this.repo
        .createQueryBuilder("a")
        .innerJoinAndSelect("a.student", "student")
        .innerJoinAndSelect("a.session", "session")
        .innerJoin("session.subject", "subject")
        .where("subject.id = :subjectId", { subjectId })
        .orderBy("a.recordedAt", "DESC")
        .getMany();
      return Ok(attendances);
    } catch {
      return Err("Greška pri učitavanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findByStudentAndSession(studentId: number, sessionId: number): Promise<Result<Attendance | null>> {
    try {
      const attendance = await this.repo
        .createQueryBuilder("a")
        .where("a.student_id = :studentId AND a.session_id = :sessionId", { studentId, sessionId })
        .getOne();
      return Ok(attendance);
    } catch {
      return Err("Greška pri proveri prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Attendance | null>> {
    try {
      return Ok(await this.repo.findOne({ where: { id }, relations: ["student", "session", "session.subject"] }));
    } catch {
      return Err("Greška pri učitavanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async deleteById(id: number): Promise<Result<void>> {
    try {
      await this.repo.delete({ id });
      return Ok(undefined);
    } catch {
      return Err("Greška pri brisanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async countByStudentAndSubject(studentId: number, subjectId: number): Promise<Result<number>> {
    try {
      const count = await this.repo
        .createQueryBuilder("a")
        .innerJoin("a.session", "s")
        .where("a.student_id = :studentId", { studentId })
        .andWhere("s.subject_id = :subjectId", { subjectId })
        .getCount();
      return Ok(count);
    } catch {
      return Err("Greška pri brojanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async isStudentEnrolled(studentId: number, subjectId: number): Promise<Result<boolean>> {
    try {
      const count = await this.repo.manager.query(
        `SELECT COUNT(*) FROM student_subjects WHERE student_id = $1 AND subject_id = $2`,
        [studentId, subjectId],
      );
      return Ok(parseInt(count[0].count) > 0);
    } catch {
      return Err("Greška pri proveri upisa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async save(student: Student, session: Session): Promise<Result<Attendance>> {
    try {
      return Ok(await this.repo.save(this.repo.create({ student, session })));
    } catch {
      return Err("Greška pri čuvanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    try {
      // Sekvencijalni upiti — pool max:1 ne podržava paralelne konekcije
      const totalStudents = await this.repo.manager.query(
        `SELECT COUNT(*) FROM student_subjects WHERE subject_id = $1`, [subjectId],
      );
      const totalSessions = await this.sessionRepo.count({ where: { subject: { id: subjectId } } });
      const totalAttendances = await this.repo.createQueryBuilder("a")
        .innerJoin("a.session", "session")
        .where("session.subject_id = :subjectId", { subjectId })
        .getCount();
      const perSession = await this.repo.createQueryBuilder("a")
        .select("s.sessionNumber", "sessionNumber")
        .addSelect("COUNT(a.id)", "count")
        .innerJoin("a.session", "s")
        .where("s.subject_id = :subjectId", { subjectId })
        .groupBy("s.sessionNumber")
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

      interface EnrolledRow { studentId: string; firstName: string; lastName: string; indexNumber: string }
      interface AttendedRow { studentId: string; sessionId: string }

      const enrolled = await this.repo.manager.query<EnrolledRow[]>(
        `SELECT s.id as "studentId", s."firstName", s."lastName", s."indexNumber"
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
          sessionMap[sess.sessionNumber] = present;
          if (present) totalCount++;
        });
        return {
          studentId: parseInt(st.studentId),
          firstName: st.firstName,
          lastName: st.lastName,
          indexNumber: st.indexNumber,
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
