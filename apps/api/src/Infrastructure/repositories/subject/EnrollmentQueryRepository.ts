import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { IEnrollmentQueryRepository } from "../../../Domain/repositories/subject/IEnrollmentQueryRepository";
import { Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { EnrolledStudentRow } from "../../../Domain/dto/subject/EnrolledStudentRow";
import { repoTry } from "../repoTry";

export class EnrollmentQueryRepository implements IEnrollmentQueryRepository {
  constructor(private readonly db: Db) {}

  findEnrolledStudents(subjectId: number): Promise<Result<EnrolledStudentRow[]>> {
    return repoTry("EnrollmentQueryRepository.findEnrolledStudents", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.execute(
        sql`SELECT st.id, st."firstName", st."lastName", st."indexNumber", st.smer, st."enrollmentYear"
            FROM student_subjects ss
            JOIN students st ON st.id = ss.student_id
            WHERE ss.subject_id = ${subjectId} AND st."isActive" = true
            ORDER BY st."lastName", st."firstName"`,
      );
      return result.rows as unknown as EnrolledStudentRow[];
    });
  }
}
