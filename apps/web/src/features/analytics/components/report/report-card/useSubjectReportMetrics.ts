import { useMemo } from "react";
import type { SessionType } from "../../../../../constants/SessionTypes";
import type { SubjectReport } from "../../../../../shared/models/SubjectReport";
import type { AtRiskStudent, LowestSession } from "./types";

interface UseSubjectReportMetricsResult {
  filteredSessions: SubjectReport["sessionAttendance"];
  filteredSessionCount: number;
  derivedAvgPct: number;
  scopedAtRisk: AtRiskStudent[];
  lowestFiltered: LowestSession[];
  atRiskCount: number;
  thresholdExceeded: number;
  nearLimit: number;
}

export function useSubjectReportMetrics(
  report: SubjectReport,
  activeSessionType: SessionType | null,
): UseSubjectReportMetricsResult {
  const filteredSessions = report.sessionAttendance;
  const filteredSessionCount = filteredSessions.length;

  const derivedAvgPct = useMemo(() => {
    if (!activeSessionType || filteredSessionCount === 0) {
      return report.avgAttendancePct;
    }
    const total = filteredSessions.reduce((sum, session) => sum + session.pct, 0);
    return Math.round(total / filteredSessionCount);
  }, [activeSessionType, filteredSessions, filteredSessionCount, report.avgAttendancePct]);

  const scopedAtRisk = useMemo((): AtRiskStudent[] => {
    if (!activeSessionType) {
      return report.studentsAtRisk as AtRiskStudent[];
    }

    return report.studentsAtRisk
      .map((student) => {
        const ratio = report.totalSessions > 0 ? filteredSessionCount / report.totalSessions : 1;
        const scopedAttended = Math.round(student.attended * ratio);
        const scopedAbsences = filteredSessionCount - scopedAttended;
        const remainingAllowed = report.absenceThreshold - scopedAbsences;
        const attendancePct = filteredSessionCount > 0
          ? Math.round((scopedAttended / filteredSessionCount) * 100)
          : 0;

        return {
          ...student,
          attended: scopedAttended,
          totalSessions: filteredSessionCount,
          attendancePct,
          remainingAllowed,
        };
      })
      .filter((student) => student.remainingAllowed <= 2);
  }, [
    activeSessionType,
    filteredSessionCount,
    report.absenceThreshold,
    report.studentsAtRisk,
    report.totalSessions,
  ]);

  const lowestFiltered = useMemo((): LowestSession[] => {
    if (!activeSessionType) {
      return report.lowestSessions;
    }
    return [...filteredSessions]
      .sort((a, b) => a.pct - b.pct)
      .slice(0, 3)
      .map(({ sessionNumber, sessionType, count, pct }) => ({
        sessionNumber,
        sessionType,
        count,
        pct,
      }));
  }, [activeSessionType, filteredSessions, report.lowestSessions]);

  const atRiskCount = scopedAtRisk.length;
  const thresholdExceeded = scopedAtRisk.filter((student) => student.remainingAllowed < 0).length;
  const nearLimit = atRiskCount - thresholdExceeded;

  return {
    filteredSessions,
    filteredSessionCount,
    derivedAvgPct,
    scopedAtRisk,
    lowestFiltered,
    atRiskCount,
    thresholdExceeded,
    nearLimit,
  };
}
