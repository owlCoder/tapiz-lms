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
      // Single QueryBuilder join — one round-trip, no eager chains, no DeprecationWarning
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

  async getStatsBySubject(subjectId: number): Promise<Result<AttendanceStats>> {
    try {
      // Koristi CTE (Common Table Expression)
      const result = await AppDataSource.query(`
        WITH subject_stats AS (
          SELECT 
            COUNT(DISTINCT s.id) as total_sessions,
            COUNT(DISTINCT ss.student_id) as total_enrolled_students,
            COUNT(a.id) as total_attendances
          FROM subjects sub
          LEFT JOIN sessions s ON s.subject_id = sub.id
          LEFT JOIN student_subjects ss ON ss.subject_id = sub.id
          LEFT JOIN attendances a ON a.session_id = s.id
          WHERE sub.id = $1
        ),
        session_breakdown AS (
          SELECT 
            s.session_number,
            COUNT(a.id) as attendance_count
          FROM sessions s
          LEFT JOIN attendances a ON a.session_id = s.id
          WHERE s.subject_id = $1
          GROUP BY s.id, s.session_number
          ORDER BY s.session_number ASC
        ),
        student_breakdown AS (
          SELECT 
            st.id,
            st.first_name,
            st.last_name,
            st.index_number,
            st.smer,
            st.enrollment_year,
            COUNT(a.id)::text as attendance_count
          FROM students st
          INNER JOIN student_subjects ss ON ss.student_id = st.id
          LEFT JOIN attendances a ON a.student_id = st.id
          LEFT JOIN sessions s ON s.id = a.session_id AND s.subject_id = $1
          WHERE ss.subject_id = $1
          GROUP BY st.id, st.first_name, st.last_name, st.index_number, st.smer, st.enrollment_year
          ORDER BY COUNT(a.id) DESC
        )
        SELECT 
          (SELECT COUNT(*) FROM students) as total_students,
          ss.total_sessions,
          ss.total_attendances,
          (SELECT json_agg(row_to_json(sb)) FROM session_breakdown sb) as per_session,
          (SELECT json_agg(row_to_json(stb)) FROM student_breakdown stb) as per_student
        FROM subject_stats ss
      `, [subjectId]);

      const stats = result[0];
      
      return Ok({
        totalStudents: parseInt(stats.total_students),
        totalSessions: parseInt(stats.total_sessions),
        totalAttendances: parseInt(stats.total_attendances),
        perSession: stats.per_session || [],
        perStudent: stats.per_student || [],
      });
    } catch {
      return Err("Greška pri učitavanju statistika", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async getMatrixBySubject(subjectId: number): Promise<Result<AttendanceMatrix>> {
      try {
      // JEDAN upit za sve podatke!
      const result = await AppDataSource.query(`
        WITH sessions_info AS (
          SELECT 
            id,
            session_number,
            ROW_NUMBER() OVER (ORDER BY session_number ASC) as idx
          FROM sessions
          WHERE subject_id = $1
          ORDER BY session_number ASC
        ),
        enrolled_students AS (
          SELECT 
            s.id as student_id,
            s.first_name,
            s.last_name,
            s.index_number
          FROM students s
          INNER JOIN student_subjects ss ON ss.student_id = s.id
          WHERE ss.subject_id = $1
          ORDER BY s.last_name ASC, s.first_name ASC
        ),
        attendance_matrix AS (
          SELECT 
            es.student_id,
            es.first_name,
            es.last_name,
            es.index_number,
            jsonb_object_agg(
              si.session_number,
              CASE WHEN a.id IS NOT NULL THEN true ELSE false END
            ) as sessions_present,
            COUNT(a.id) as total_count
          FROM enrolled_students es
          CROSS JOIN sessions_info si
          LEFT JOIN attendances a ON a.student_id = es.student_id AND a.session_id = si.id
          GROUP BY es.student_id, es.first_name, es.last_name, es.index_number
          ORDER BY es.last_name ASC, es.first_name ASC
        )
        SELECT 
          (SELECT json_agg(session_number ORDER BY session_number ASC) 
          FROM sessions_info) as session_numbers,
          (SELECT json_agg(row_to_json(am)) FROM attendance_matrix am) as rows,
          (SELECT COUNT(*) FROM sessions_info) as total_sessions,
          (SELECT COUNT(*) FROM enrolled_students) as enrolled_count
      `, [subjectId]);

      const data = result[0];
      
      return Ok({
        sessionNumbers: data.session_numbers || [],
        rows: data.rows || [],
        totalSessions: parseInt(data.total_sessions),
        enrolledCount: parseInt(data.enrolled_count),
      });
    } catch {
      return Err("Greška pri učitavanju matrice prisustva", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
