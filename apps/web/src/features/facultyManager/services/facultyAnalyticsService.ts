import apiClient from "../../../services/apiClient";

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

export const facultyAnalyticsService = {
  getKpi: (days = 30) =>
    apiClient.get<FacultyKpiSummary>("/faculty-manager/analytics/kpi", { params: { days } }),
};
