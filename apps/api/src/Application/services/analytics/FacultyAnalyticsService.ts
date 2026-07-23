import type { AssistantWorkloadKpi, DepartmentComparisonRow, FacultyHealthScore, FacultyKpiSummary } from "../../../Domain/dto/analytics/FacultyAnalyticsDto";
import type { IFacultyAnalyticsRepository } from "../../../Domain/repositories/analytics/IFacultyAnalyticsRepository";
import type { IFacultyAnalyticsService } from "../../../Domain/services/analytics/IFacultyAnalyticsService";
import type { Result } from "../../../shared/result";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";

const CACHE_TTL_SECONDS = 5 * 60; // 5 minutes

export class FacultyAnalyticsService implements IFacultyAnalyticsService {
  constructor(private readonly repo: IFacultyAnalyticsRepository) {}

  getKpi(facultyId: number, days = 30): Promise<Result<FacultyKpiSummary>> {
    const key = `analytics:faculty-kpi:${facultyId}:${days}`;
    return getOrSet(key, CACHE_TTL_SECONDS, () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      return this.repo.getKpiSummary(facultyId, since);
    });
  }

  getHealthScore(facultyId: number, days = 30): Promise<Result<FacultyHealthScore>> {
    const key = `analytics:faculty-health-score:${facultyId}:${days}`;
    return getOrSet(key, CACHE_TTL_SECONDS, () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      return this.repo.getHealthScore(facultyId, since);
    });
  }

  getAssistantWorkload(facultyId: number, days = 30): Promise<Result<AssistantWorkloadKpi[]>> {
    const key = `analytics:faculty-workload:${facultyId}:${days}`;
    return getOrSet(key, CACHE_TTL_SECONDS, () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      return this.repo.getAssistantWorkload(facultyId, since);
    });
  }

  getDepartmentComparison(facultyId: number, days = 30): Promise<Result<DepartmentComparisonRow[]>> {
    const key = `analytics:faculty-department-comparison:${facultyId}:${days}`;
    return getOrSet(key, CACHE_TTL_SECONDS, () => {
      const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
      return this.repo.getDepartmentComparison(facultyId, since);
    });
  }
}
