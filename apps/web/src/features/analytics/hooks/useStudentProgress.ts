// Container hook assembling a single student's attendance progress series
// from existing attendance react-query hooks. No new endpoint is introduced.
import { useMemo } from "react";
import { useAttendanceMatrix, useSessions } from "../../attendance";
import {
  buildAttendanceProgressSeries,
  summarizeAttendanceProgress,
  type StudentProgressPoint,
  type StudentProgressSummary,
} from "../utils/studentProgressSeries";
import type { Session } from "../../../shared/models/Session";

export interface UseStudentProgressResult {
  series: StudentProgressPoint[];
  summary: StudentProgressSummary;
  isLoading: boolean;
  isError: boolean;
  isEmpty: boolean;
}

const EMPTY_SUMMARY: StudentProgressSummary = { present: 0, absent: 0, total: 0, rate: 0 };

/**
 * Assemble an over-time attendance trajectory for one student in one subject.
 * Reuses the attendance matrix + session list already cached for the subject;
 * the student is matched by studentId against the matrix rows.
 */
export function useStudentProgress(studentId: number | null, subjectId: number | null): UseStudentProgressResult {
  const enabled = studentId !== null && subjectId !== null;

  const { data: matrix, isLoading: matrixLoading, isError: matrixError } = useAttendanceMatrix(enabled ? subjectId : null);
  const { data: sessions = [], isLoading: sessionsLoading, isError: sessionsError } = useSessions(enabled ? subjectId : null);

  const matrixRow = useMemo(
    () => (studentId !== null ? matrix?.rows.find((r) => r.studentId === studentId) : undefined),
    [matrix, studentId],
  );

  const series = useMemo(
    () => buildAttendanceProgressSeries(matrixRow, sessions as Session[]),
    [matrixRow, sessions],
  );

  const summary = useMemo(
    () => (enabled ? summarizeAttendanceProgress(matrixRow, sessions as Session[]) : EMPTY_SUMMARY),
    [enabled, matrixRow, sessions],
  );

  const isLoading = enabled && (matrixLoading || sessionsLoading);

  return {
    series,
    summary,
    isLoading,
    isError: matrixError || sessionsError,
    isEmpty: !isLoading && series.length === 0,
  };
}
