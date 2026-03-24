import { AppDataSource } from "../../config/database";
import { Attendance } from "../../entities/Attendance";
import { Student } from "../../entities/Student";
import { Session } from "../../entities/Session";
import { IAttendanceRepository } from "../../Domain/repositories/IAttendanceRepository";
import { ErrorCode, StatusByCode } from "../../core/ErrorCode";
import { AttendanceMatrix, AttendanceStats } from "../../Domain/dto/AttendanceStats";
import { Result, Ok, Err } from "../../core/Result";

export class AttendanceRepository implements IAttendanceRepository {
  private get repo() {
    return AppDataSource.getRepository(Attendance);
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
    } catch (e) {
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
    } catch (e) {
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
    } catch (e) {
      return Err("Greška pri proveri prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findById(id: number): Promise<Result<Attendance | null>> {
    try {
      const attendance = await this.repo.findOne({
        where: { id },
        relations: ["student", "session", "session.subject"],
      });
      return Ok(attendance);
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

  async save(student: Student, session: Session): Promise<Result<Attendance>> {
    try {
      const attendance = this.repo.create({ student, session });
      return Ok(await this.repo.save(attendance));
    } catch (e) {
      return Err("Greška pri čuvanju prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /**
   * OPTIMIZOVANO: Sve agregacije se izvršavaju paralelno, ali sa optimizovanim upitima
   * Zadržava POTPUNO ISTI format podataka kao original
   */
  async getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    try {
      const [totalStudents, totalSessions, totalAttendances, perSession, perStudent] = await Promise.all([
        // 1. Ukupan broj studenata (isti kao original)
        AppDataSource.getRepository(Student).count(),
        
        // 2. Ukupan broj session-a (isti kao original)
        AppDataSource.getRepository(Session).count({
          where: { subject: { id: subjectId } },
        }),
        
        // 3. Ukupan broj prisustava (isti kao original)
        this.repo
          .createQueryBuilder("a")
          .innerJoin("a.session", "session")
          .where("session.subject_id = :subjectId", { subjectId })
          .getCount(),
        
        // 4. OPTIMIZOVANO: Prisustva po session-u (brže, isti format)
        AppDataSource.query(
          `SELECT 
            s."sessionNumber" as "sessionNumber",
            COUNT(a.id)::text as count
           FROM sessions s
           LEFT JOIN attendances a ON a.session_id = s.id
           WHERE s.subject_id = $1
           GROUP BY s.id, s."sessionNumber"
           ORDER BY s."sessionNumber" ASC`,
          [subjectId]
        ),
        
        // 5. OPTIMIZOVANO: Prisustva po studentu (brže, isti format)
        AppDataSource.query(
          `SELECT 
            st."firstName", 
            st."lastName", 
            st."indexNumber", 
            st.smer, 
            st."enrollmentYear", 
            COUNT(a.id)::text AS count
           FROM students st
           INNER JOIN student_subjects ss ON ss.student_id = st.id
           LEFT JOIN attendances a ON a.student_id = st.id
           LEFT JOIN sessions s ON s.id = a.session_id AND s.subject_id = $1
           WHERE ss.subject_id = $1
           GROUP BY st.id, st."firstName", st."lastName", st."indexNumber", st.smer, st."enrollmentYear"
           ORDER BY COUNT(a.id) DESC`,
          [subjectId]
        ),
      ]);

      return Ok({ totalStudents, totalSessions, totalAttendances, perSession, perStudent });
    } catch (e) {
      console.error('[DB] Stats error:', e);
      return Err("Greška pri učitavanju statistika", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  /**
   * OPTIMIZOVANO: Matrica prisustva
   * Zadržava POTPUNO ISTI format podataka kao original
   */
  async getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>> {
    try {
      // 1. Učitaj sve session-e (isti kao original)
      const sessions = await AppDataSource.getRepository(Session).find({
        where: { subject: { id: subjectId } },
        order: { sessionNumber: "ASC" },
      });
      const sessionNumbers = sessions.map((s: Session) => s.sessionNumber);

      // 2. OPTIMIZOVANO: Učitaj upisane studente (brže, isti format)
      const enrolled: any[] = await AppDataSource.query(
        `SELECT s.id as "studentId", s."firstName", s."lastName", s."indexNumber"
         FROM student_subjects ss
         JOIN students s ON s.id = ss.student_id
         WHERE ss.subject_id = $1
         ORDER BY s."lastName" ASC, s."firstName" ASC`,
        [subjectId],
      );

      // 3. OPTIMIZOVANO: Učitaj sva prisustva (isti kao original)
      const raw: any[] = await this.repo
        .createQueryBuilder("a")
        .select("a.student_id", "studentId")
        .addSelect("s.id", "sessionId")
        .innerJoin("a.session", "s")
        .where("s.subject_id = :subjectId", { subjectId })
        .getRawMany();

      // 4. Kreiraj Set za brzu proveru (isti kao original)
      const attended = new Set<string>(raw.map((r) => `${r.studentId}-${r.sessionId}`));

      // 5. Formiraj redove (isti kao original)
      const rows = enrolled.map((st) => {
        const sessionMap: Record<number, boolean> = {};
        let totalCount = 0;
        sessions.forEach((sess: Session) => {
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
    } catch (e) {
      console.error('[DB] Matrix error:', e);
      return Err("Greška pri učitavanju matrice prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}