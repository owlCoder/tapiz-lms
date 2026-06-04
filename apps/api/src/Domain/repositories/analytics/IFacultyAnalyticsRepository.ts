import type { FacultyKpiSummary } from "../../dto/analytics/FacultyAnalyticsDto";
import type { Result } from "../../../shared/result";

export interface IFacultyAnalyticsRepository {
  getKpiSummary(facultyId: number, sinceDate: Date): Promise<Result<FacultyKpiSummary>>;
}
