// src/Database/repositories/subject/EnrollmentQueryRepository.ts
import { DataSource } from "typeorm";
import { IEnrollmentQueryRepository } from "../../../Domain/repositories/subject/IEnrollmentQueryRepository";
import { Result, Ok, Err } from "../../../core/Result";
import { ErrorCode, StatusByCode } from "../../../core/ErrorCode";
import { EnrolledStudentRow } from "../../../Domain/dto/subject/EnrolledStudentRow";

export class EnrollmentQueryRepository implements IEnrollmentQueryRepository {
  constructor(private dataSource: DataSource) {}

  async findEnrolledStudents(subjectId: number): Promise<Result<EnrolledStudentRow[]>> {
    try {
      const rows = await this.dataSource.query(
        `SELECT st.id, st."firstName", st."lastName", st."indexNumber", st.smer, st."enrollmentYear"
         FROM student_subjects ss
         JOIN students st ON st.id = ss.student_id
         WHERE ss.subject_id = $1 AND st."isActive" = true
         ORDER BY st."lastName", st."firstName"`,
        [subjectId]
      );
      return Ok(rows);
    } catch {
      return Err("Greška pri učitavanju upisanih studenata", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}