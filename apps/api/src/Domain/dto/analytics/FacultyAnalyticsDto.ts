export interface SubjectActivityKpi {
  subjectId: number;
  subjectName: string;
  activeQuizCount: number;
  postCount: number;
  sessionCount: number;
  avgAttendanceRate: number | null;
}

export interface AtRiskStudentKpi {
  studentId: number;
  studentName: string;
  subjectId: number;
  subjectName: string;
  absences: number;
  totalSessions: number;
}

export interface FacultyKpiSummary {
  subjectActivity: SubjectActivityKpi[];
  atRiskStudents: AtRiskStudentKpi[];
  totalActiveAssistants: number;
  totalActiveStudents: number;
}

export interface AssistantWorkloadKpi {
  assistantId: number;
  firstName: string;
  lastName: string;
  subjectCount: number;
  sessionCount: number;
  studentCount: number;
}

/**
 * One row in the faculty manager's cross-department analytics comparison. `departmentId: null` /
 * `departmentName: "Unassigned"` (i18n-resolved on the frontend) rolls up every subject/assistant
 * with no department link — never dropped from the breakdown.
 */
export interface DepartmentComparisonRow {
  departmentId: number | null;
  departmentName: string;
  subjectCount: number;
  assistantCount: number;
  studentCount: number;
  avgAttendanceRate: number | null;
  avgGrade: number | null;
}

/** Traffic-light band for `FacultyHealthScore.band`. */
export type HealthScoreBand = "green" | "yellow" | "red";

/** One weighted sub-score feeding into the composite `FacultyHealthScore`. */
export interface HealthSubScore {
  /** 0-100, already normalized. */
  score: number;
  /** Weight used in the composite (0-1, all four sum to 1). */
  weight: number;
  /** Raw figures behind the score, for display/debugging (e.g. `{ avgAttendanceRate: 82 }`). */
  detail: Record<string, number | null>;
}

/**
 * Deterministic weighted-average institution health score for a faculty manager's faculty.
 * See `FacultyAnalyticsRepository.getHealthScore` for the exact formula/weights/thresholds.
 */
export interface FacultyHealthScore {
  /** 0-100 composite, round(sum(subScore.score * subScore.weight)). */
  score: number;
  band: HealthScoreBand;
  attendance: HealthSubScore;
  grades: HealthSubScore;
  activity: HealthSubScore;
  licenseUtilization: HealthSubScore;
}
