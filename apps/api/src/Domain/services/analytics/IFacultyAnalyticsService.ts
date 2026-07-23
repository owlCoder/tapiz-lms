import type { AssistantWorkloadKpi, DepartmentComparisonRow, FacultyHealthScore, FacultyKpiSummary } from "../../dto/analytics/FacultyAnalyticsDto";
import type { Result } from "../../../shared/result";

export interface IFacultyAnalyticsService {
  getKpi(facultyId: number, days?: number): Promise<Result<FacultyKpiSummary>>;
  getHealthScore(facultyId: number, days?: number): Promise<Result<FacultyHealthScore>>;
  getAssistantWorkload(facultyId: number, days?: number): Promise<Result<AssistantWorkloadKpi[]>>;
  getDepartmentComparison(facultyId: number, days?: number): Promise<Result<DepartmentComparisonRow[]>>;
}
