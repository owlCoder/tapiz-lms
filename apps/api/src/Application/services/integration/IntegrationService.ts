import type { IIntegrationService } from "../../../Domain/services/integration/IIntegrationService";
import type { IIntegrationRepository, IntegrationScope } from "../../../Domain/repositories/integration/IIntegrationRepository";
import type { Result } from "../../../shared/result";
import type { IntegrationGradeDto } from "../../../Domain/dto/integration/IntegrationGradeDto";
import type { Student } from "../../../Domain/models/Student";

export class IntegrationService implements IIntegrationService {
  constructor(private readonly repo: IIntegrationRepository) {}

  getGrades(scope: IntegrationScope, subjectId: number, studentId?: number): Promise<Result<IntegrationGradeDto[]>> {
    return this.repo.getGrades(scope, subjectId, studentId);
  }

  getStudents(scope: IntegrationScope, subjectId: number): Promise<Result<Student[]>> {
    return this.repo.getStudents(scope, subjectId);
  }
}
