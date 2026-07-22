import type { Result } from "../../../shared/result";
import type { IntegrationGradeDto } from "../../dto/integration/IntegrationGradeDto";
import type { Student } from "../../models/Student";

export interface IntegrationScope {
  universityId: number | null;
  facultyId: number | null;
}

export interface IIntegrationRepository {
  /**
   * Grades for one subject, scoped to the caller's institution (subject's owning assistant must belong to it).
   * When `studentId` is omitted, returns rows for every student enrolled in the subject.
   */
  getGrades(scope: IntegrationScope, subjectId: number, studentId?: number): Promise<Result<IntegrationGradeDto[]>>;
  /** Students enrolled in one subject, scoped to the caller's institution. */
  getStudents(scope: IntegrationScope, subjectId: number): Promise<Result<Student[]>>;
}
