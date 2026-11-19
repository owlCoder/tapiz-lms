import apiClient from "../../client/apiClient";
import { facultyManagerApi } from "../../client/facultyManagerApi";
import type { FmGetHealthScore200ResponseBandEnum } from "../../generated/model";

export interface SubjectActivityKpi {
  subjectId:         number;
  subjectName:       string;
  activeQuizCount:   number;
  postCount:         number;
  sessionCount:      number;
  avgAttendanceRate: number | null;
}

export interface AtRiskStudentKpi {
  studentId:    number;
  studentName:  string;
  subjectId:    number;
  subjectName:  string;
  absences:     number;
  totalSessions: number;
}

export interface FacultyKpiSummary {
  subjectActivity:        SubjectActivityKpi[];
  atRiskStudents:         AtRiskStudentKpi[];
  totalActiveAssistants:  number;
  totalActiveStudents:    number;
}

/** One weighted sub-score feeding into `FacultyHealthScore` — mirrors the backend's `HealthSubScore`. */
export interface HealthSubScore {
  score: number;
  weight: number;
  detail: Record<string, number | null>;
}

/** Institution Health Score — 0-100 composite + green/yellow/red band, with a 4-way breakdown. */
export interface FacultyHealthScore {
  score: number;
  band: FmGetHealthScoreBand;
  attendance: HealthSubScore;
  grades: HealthSubScore;
  activity: HealthSubScore;
  licenseUtilization: HealthSubScore;
}

export type FmGetHealthScoreBand = FmGetHealthScore200ResponseBandEnum;

export interface AssistantWorkloadKpi {
  assistantId:  number;
  firstName:    string;
  lastName:     string;
  subjectCount: number;
  sessionCount: number;
  studentCount: number;
}

/** One row in the cross-department analytics comparison — `departmentId: null` is the "Unassigned" bucket. */
export interface DepartmentComparisonRow {
  departmentId:      number | null;
  departmentName:    string;
  subjectCount:      number;
  assistantCount:    number;
  studentCount:      number;
  avgAttendanceRate: number | null;
  avgGrade:          number | null;
}

export const facultyAnalyticsService = {
  getKpi: (days = 30) =>
    apiClient.get<FacultyKpiSummary>("/faculty-manager/analytics/kpi", { params: { days } }),

  getHealthScore: () =>
    facultyManagerApi.fmGetHealthScore().then((r) => r.data as unknown as FacultyHealthScore),

  getAssistantWorkload: () =>
    apiClient.get<AssistantWorkloadKpi[]>("/faculty-manager/analytics/assistant-workload"),

  getDepartmentComparison: () =>
    apiClient.get<DepartmentComparisonRow[]>("/faculty-manager/analytics/departments"),
};
