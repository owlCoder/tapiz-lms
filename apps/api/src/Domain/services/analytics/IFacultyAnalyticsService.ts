import type { FacultyKpiSummary } from "../../dto/analytics/FacultyAnalyticsDto";
import type { Result } from "../../../shared/result";

export interface IFacultyAnalyticsService {
  getKpi(facultyId: number, days?: number): Promise<Result<FacultyKpiSummary>>;
}
