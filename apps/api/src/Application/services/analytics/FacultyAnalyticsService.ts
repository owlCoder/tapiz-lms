import type { AssistantWorkloadKpi, DepartmentComparisonRow, FacultyHealthScore, FacultyKpiSummary } from "../../../Domain/dto/analytics/FacultyAnalyticsDto";
import type { IFacultyAnalyticsRepository } from "../../../Domain/repositories/analytics/IFacultyAnalyticsRepository";
import type { IFacultyAnalyticsService } from "../../../Domain/services/analytics/IFacultyAnalyticsService";
import { Ok, resultErrorMessage, type Result } from "../../../shared/result";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";

const CACHE_TTL_SECONDS = 5 * 60; // 5 minutes

export class FacultyAnalyticsService implements IFacultyAnalyticsService {
  constructor(private readonly repo: IFacultyAnalyticsRepository) {}

  /**
   * The repositories return `Err` as a *value*, and `getOrSet` caches whatever the fetcher resolves
   * to — so passing a `Result` straight through would persist a failure for the full TTL, turning a
   * momentary DB blip into 5 minutes of hard errors on every FM dashboard. Throwing inside the
   * fetcher keeps failures out of the cache; the `.catch(() => null)` then falls back to a direct
   * read. Same idiom as `SubjectBaseService.getAll`.
   */
  private async cached<T>(key: string, fetch: () => Promise<Result<T>>): Promise<Result<T>> {
    const data = await getOrSet(key, CACHE_TTL_SECONDS, () =>
      fetch().then((r) => { if (!r.ok) throw new Error(resultErrorMessage(r.error)); return r.value; })
    ).catch(() => null);
    if (data !== null) return Ok(data);
    return fetch();
  }

  private static since(days: number): Date {
    return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  }

  getKpi(facultyId: number, days = 30): Promise<Result<FacultyKpiSummary>> {
    return this.cached(`analytics:faculty-kpi:${facultyId}:${days}`, () =>
      this.repo.getKpiSummary(facultyId, FacultyAnalyticsService.since(days)));
  }

  getHealthScore(facultyId: number, days = 30): Promise<Result<FacultyHealthScore>> {
    return this.cached(`analytics:faculty-health-score:${facultyId}:${days}`, () =>
      this.repo.getHealthScore(facultyId, FacultyAnalyticsService.since(days)));
  }

  getAssistantWorkload(facultyId: number, days = 30): Promise<Result<AssistantWorkloadKpi[]>> {
    return this.cached(`analytics:faculty-workload:${facultyId}:${days}`, () =>
      this.repo.getAssistantWorkload(facultyId, FacultyAnalyticsService.since(days)));
  }

  getDepartmentComparison(facultyId: number, days = 30): Promise<Result<DepartmentComparisonRow[]>> {
    return this.cached(`analytics:faculty-department-comparison:${facultyId}:${days}`, () =>
      this.repo.getDepartmentComparison(facultyId, FacultyAnalyticsService.since(days)));
  }
}
