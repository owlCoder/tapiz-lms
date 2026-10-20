import { sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import type { IIntegrationRepository, IntegrationScope } from "../../../Domain/repositories/integration/IIntegrationRepository";
import type { IntegrationGradeDto } from "../../../Domain/dto/integration/IntegrationGradeDto";
import { Student } from "../../../Domain/models/Student";
import { Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { repoTry } from "../repoTry";
import { mysqlRows } from "../shared/mysqlWrites";

/** `subject_id`'s owning assistant must belong to the caller's institution — subjects have no
 *  direct facultyId/universityId column, only via the assistant that owns them.
 *
 *  Checking `universityId` before `facultyId` is safe because `ApiKeyService.create` rejects a key
 *  bound to both (API_KEY_BOUND_TARGET_REQUIRED), so at most one is ever set. If that invariant is
 *  ever relaxed, this must become an AND of both conditions instead of a first-match.
 *  Fails closed (`FALSE`) when neither is present, so an unscoped key can never read anything. */
function scopeCondition(scope: IntegrationScope) {
  if (scope.universityId) return sql`a.\`universityId\` = ${scope.universityId}`;
  if (scope.facultyId) return sql`a.\`facultyId\` = ${scope.facultyId}`;
  return sql`FALSE`;
}

export class IntegrationRepository implements IIntegrationRepository {
  constructor(private readonly db: Db) {}

  getGrades(scope: IntegrationScope, subjectId: number, studentId?: number): Promise<Result<IntegrationGradeDto[]>> {
    return repoTry("IntegrationRepository.getGrades", MessageCode.INTERNAL_ERROR, async () => {
      const studentFilter = studentId ? sql`AND sr.\`studentId\` = ${studentId}` : sql``;
      const result = await this.db.execute(sql`
        SELECT st.id AS student_id, st.\`indexNumber\` AS student_index, st.\`firstName\` AS student_first_name, st.\`lastName\` AS student_last_name,
               s.id AS subject_id, s.name AS subject_name, sc.id AS column_id, sc.name AS column_name, cell.value AS value
        FROM subjects s
        JOIN assistants a ON a.id = s.assistant_id
        JOIN score_sheets sh ON sh.subject_id = s.id
        JOIN score_rows sr ON sr.sheet_id = sh.id ${studentFilter}
        JOIN students st ON st.id = sr.\`studentId\`
        JOIN score_columns sc ON sc.sheet_id = sh.id
        LEFT JOIN score_cells cell ON cell.row_id = sr.id AND cell.column_id = sc.id
        WHERE s.id = ${subjectId} AND ${scopeCondition(scope)}
        ORDER BY st.\`lastName\`, st.\`firstName\`, sc.position
      `);
      const rows = mysqlRows<Record<string, unknown>>(result);
      return rows.map((row) => ({
        studentId: Number(row.student_id),
        studentIndexNumber: Number(row.student_index),
        studentFirstName: String(row.student_first_name),
        studentLastName: String(row.student_last_name),
        subjectId: Number(row.subject_id),
        subjectName: String(row.subject_name),
        columnId: Number(row.column_id),
        columnName: String(row.column_name),
        value: row.value == null ? null : String(row.value),
      }));
    });
  }

  getStudents(scope: IntegrationScope, subjectId: number): Promise<Result<Student[]>> {
    return repoTry("IntegrationRepository.getStudents", MessageCode.INTERNAL_ERROR, async () => {
      const result = await this.db.execute(sql`
        SELECT st.id, st.smer, st.\`indexNumber\`, st.\`enrollmentYear\`, st.\`lastName\`, st.\`firstName\`,
               st.email, st.\`universityId\`, st.\`facultyId\`
        FROM students st
        JOIN student_subjects ss ON ss.student_id = st.id
        JOIN subjects s ON s.id = ss.subject_id
        JOIN assistants a ON a.id = s.assistant_id
        WHERE s.id = ${subjectId} AND ${scopeCondition(scope)}
        ORDER BY st.\`lastName\`, st.\`firstName\`
      `);
      const rows = mysqlRows<Record<string, unknown>>(result);
      return rows.map((row) => Object.assign(new Student(), {
        id: Number(row.id),
        smer: String(row.smer),
        indexNumber: Number(row.indexNumber),
        enrollmentYear: Number(row.enrollmentYear),
        lastName: String(row.lastName),
        firstName: String(row.firstName),
        email: String(row.email),
        universityId: row.universityId == null ? null : Number(row.universityId),
        facultyId: row.facultyId == null ? null : Number(row.facultyId),
      }));
    });
  }
}
