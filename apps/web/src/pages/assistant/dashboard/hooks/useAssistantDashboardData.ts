import { useMemo } from "react";
import { useWeeklyReport, useMonthlyReport } from "../../../../features/analytics/hooks/useReportQueries";
import { useStudents } from "../../../../features/students/hooks/useStudentQueries";
import { useMySubjects, useInactiveSubjects } from "../../../../features/subjects/hooks/useSubjectQueries";
import type { AtRiskStudent } from "../../../../shared/types/StatsRow";
import type { DashboardDataModel } from "../types";

export function useAssistantDashboardData(): DashboardDataModel {
  const { data: weeklyReport, isLoading: loadingWeekly } = useWeeklyReport();
  const { data: monthlyReport, isLoading: loadingMonthly } = useMonthlyReport();
  const { data: studentsPage, isLoading: loadingStudents } = useStudents(1, 1);
  const { data: activeSubjects, isLoading: loadingSubjects } = useMySubjects();
  const { data: inactiveSubjects } = useInactiveSubjects();

  const isLoading = loadingWeekly || loadingMonthly || loadingStudents || loadingSubjects;
  const totalStudents = studentsPage?.total ?? null;
  const activeSubjCount = activeSubjects?.length ?? null;
  const inactiveSubjCount = inactiveSubjects?.length ?? 0;
  const weeklyReports = useMemo(() => weeklyReport?.reports ?? [], [weeklyReport]);
  const monthlyReports = useMemo(() => monthlyReport?.reports ?? [], [monthlyReport]);
  const weeklyTotalSessions = weeklyReports.reduce((sum, report) => sum + report.totalSessions, 0);

  const weeklyTotalWeight = weeklyReports.reduce((sum, report) => sum + report.totalSessions, 0);
  const weeklyAvg = weeklyTotalWeight > 0
    ? Math.round(
      weeklyReports.reduce(
        (sum, report) => sum + report.avgAttendancePct * report.totalSessions,
        0,
      ) / weeklyTotalWeight,
    )
    : null;

  const monthlyTotalWeight = monthlyReports.reduce((sum, report) => sum + report.totalSessions, 0);
  const monthlyAvg = monthlyTotalWeight > 0
    ? Math.round(
      monthlyReports.reduce(
        (sum, report) => sum + report.avgAttendancePct * report.totalSessions,
        0,
      ) / monthlyTotalWeight,
    )
    : null;

  const uniqueAtRisk: AtRiskStudent[] = useMemo(
    () => monthlyReports
      .flatMap((report) =>
        report.studentsAtRisk.map((student) => ({
          ...student,
          subjectName: report.subjectName,
          subjectCode: report.subjectCode,
          threshold: report.absenceThreshold,
        })))
      .filter(
        (student, index, list) =>
          list.findIndex((candidate) => candidate.studentId === student.studentId) === index,
      ),
    [monthlyReports],
  );

  const subjectOptions = useMemo(
    () =>
      monthlyReports.map((report) => ({
        id: report.subjectId,
        name: report.subjectName,
        academicYear: report.academicYear,
      })),
    [monthlyReports],
  );

  const subjectsSorted = useMemo(
    () => [...weeklyReports].sort((a, b) => b.avgAttendancePct - a.avgAttendancePct),
    [weeklyReports],
  );

  return {
    isLoading,
    totalStudents,
    activeSubjCount,
    inactiveSubjCount,
    weeklyReports,
    monthlyReports,
    weeklyTotalSessions,
    weeklyAvg,
    monthlyAvg,
    uniqueAtRisk,
    subjectOptions,
    subjectsSorted,
  };
}
