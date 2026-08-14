import type { Result } from "../../../shared/result";
import type { IntegrationGradeDto } from "../../dto/integration/IntegrationGradeDto";
import type { IntegrationScope } from "../../repositories/integration/IIntegrationRepository";
import type { Student } from "../../models/Student";
import type { IntegrationCatalogDto } from "../../dto/integration/IntegrationCatalogDto";

export interface IIntegrationService {
  getGrades(scope: IntegrationScope, subjectId: number, studentId?: number): Promise<Result<IntegrationGradeDto[]>>;
  getStudents(scope: IntegrationScope, subjectId: number): Promise<Result<Student[]>>;
  getCatalog(): Promise<Result<IntegrationCatalogDto>>;
}
