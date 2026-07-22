import type { Result } from "../../../shared/result";
import type { IntegrationGradeDto } from "../../dto/integration/IntegrationGradeDto";
import type { IntegrationScope } from "../../repositories/integration/IIntegrationRepository";
import type { Student } from "../../models/Student";

export interface IIntegrationService {
  getGrades(scope: IntegrationScope, subjectId: number, studentId?: number): Promise<Result<IntegrationGradeDto[]>>;
  getStudents(scope: IntegrationScope, subjectId: number): Promise<Result<Student[]>>;
}
