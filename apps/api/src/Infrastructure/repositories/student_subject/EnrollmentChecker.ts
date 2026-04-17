import { DataSource } from "typeorm";
import { StatusByCode, ErrorCode } from "../../../core/ErrorCode";
import { Err, Ok, Result } from "../../../core/Result";
import { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";

export class EnrollmentChecker implements IEnrollmentChecker {
  constructor(private dataSource: DataSource) {}

  async isStudentEnrolled(studentId: number, subjectId: number): Promise<Result<boolean>> {
    try {
      const count = await this.dataSource.query(
        `SELECT COUNT(*) FROM student_subjects WHERE student_id = $1 AND subject_id = $2`,
        [studentId, subjectId],
      );
      return Ok(parseInt(count[0].count) > 0);
    } catch {
      return Err("Greška pri proveri upisa", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}