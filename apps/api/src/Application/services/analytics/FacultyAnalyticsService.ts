import type { FacultyKpiSummary } from "../../../Domain/dto/analytics/FacultyAnalyticsDto";
import type { IFacultyAnalyticsRepository } from "../../../Domain/repositories/analytics/IFacultyAnalyticsRepository";
import type { IFacultyAnalyticsService } from "../../../Domain/services/analytics/IFacultyAnalyticsService";
import type { Result } from "../../../shared/result";

export class FacultyAnalyticsService implements IFacultyAnalyticsService {
  constructor(private readonly repo: IFacultyAnalyticsRepository) {}

  getKpi(facultyId: number, days = 30): Promise<Result<FacultyKpiSummary>> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return this.repo.getKpiSummary(facultyId, since);
  }
}
