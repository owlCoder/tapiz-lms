import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { IEnrollmentQueryRepository } from "../../../Domain/repositories/subject/IEnrollmentQueryRepository";
import { Result, Ok, Err } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { EnrolledStudentRow } from "../../../Domain/dto/subject/EnrolledStudentRow";

export class EnrollmentQueryRepository implements IEnrollmentQueryRepository {
  constructor(private readonly db: Db) {}

  async findEnrolledStudents(subjectId: number): Promise<Result<EnrolledStudentRow[]>> {
    try {
      const result = await this.db.execute(
        sql`SELECT st.id, st."firstName", st."lastName", st."indexNumber", st.smer, st."enrollmentYear"
            FROM student_subjects ss
            JOIN students st ON st.id = ss.student_id
            WHERE ss.subject_id = ${subjectId} AND st."isActive" = true
            ORDER BY st."lastName", st."firstName"`,
      );
      return Ok(result.rows as unknown as EnrolledStudentRow[]);
    } catch {
      return Err("Greška pri učitavanju upisanih studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
