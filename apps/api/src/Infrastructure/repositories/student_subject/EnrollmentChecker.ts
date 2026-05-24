import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Err, Ok, Result } from "../../../shared/result";
import { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";

export class EnrollmentChecker implements IEnrollmentChecker {
  constructor(private readonly db: Db) {}

  async isStudentEnrolled(studentId: number, subjectId: number): Promise<Result<boolean>> {
    try {
      const result = await this.db.execute(
        sql`SELECT COUNT(*) FROM student_subjects WHERE student_id = ${studentId} AND subject_id = ${subjectId}`,
      );
      return Ok(parseInt((result.rows[0] as { count: string }).count) > 0);
    } catch {
      return Err("Greška pri proveri upisa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
