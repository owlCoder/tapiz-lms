import type { FacultyAnalyticsRepository, FacultyKpiSummary } from "../../../Infrastructure/repositories/analytics/FacultyAnalyticsRepository";
import type { Result } from "../../../shared/result";

export class FacultyAnalyticsService {
  constructor(private readonly repo: FacultyAnalyticsRepository) {}

  getKpi(facultyId: number, days = 30): Promise<Result<FacultyKpiSummary>> {
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
    return this.repo.getKpiSummary(facultyId, since);
  }
}
