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
      // EXISTS short-circuits as soon as a matching row is found and returns a plain boolean,
      // which beats counting rows we will only ever compare to zero.
      const [result] = await this.db.execute(
        sql`SELECT EXISTS(SELECT 1 FROM student_subjects WHERE student_id = ${studentId} AND subject_id = ${subjectId}) AS has_enrollment`,
      );
      const row = (result as unknown as Array<{ has_enrollment: boolean | number }>)[0];
      return Boolean(row?.has_enrollment);
    });
  }
}
