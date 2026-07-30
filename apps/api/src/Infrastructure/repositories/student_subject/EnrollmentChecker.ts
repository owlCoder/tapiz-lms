import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { MessageCode } from "../../../shared/errorCode";
import { Result } from "../../../shared/result";
import { IEnrollmentChecker } from "../../../Domain/repositories/student_subject/IEnrollmentChecker";
import { repoTry } from "../repoTry";

export class EnrollmentChecker implements IEnrollmentChecker {
  constructor(private readonly db: Db) {}

  isStudentEnrolled(studentId: number, subjectId: number): Promise<Result<boolean>> {
    return repoTry("EnrollmentChecker.isStudentEnrolled", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.execute(
        sql`SELECT COUNT(*) FROM student_subjects WHERE student_id = ${studentId} AND subject_id = ${subjectId}`,
      );
      return parseInt((result.rows[0] as { count: string }).count) > 0;
    });
  }
}
