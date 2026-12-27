import { useMemo } from "react";
import { useAttendanceMatrix, useAttendanceStats, useSessions } from "../../../attendance";
import type { SessionType } from "../../../../constants/SessionTypes";
import type { Subject } from "../../../../shared/models/Subject";
import { useFilteredAttendance } from "../../hooks/useFilteredAttendance";
import { summarize } from "./figures";

/** One subject's attendance, narrowed to a kind of session when one is chosen. */
export function useSubjectFigures(subject: Subject | null, type: SessionType | null) {
  const id = subject?.id ?? null;
  const statsQuery = useAttendanceStats(id);
  const matrixQuery = useAttendanceMatrix(id);
  const { data: sessions = [] } = useSessions(id);
  const { stats, matrix } = useFilteredAttendance(statsQuery.data, matrixQuery.data, sessions, type);
  const threshold = subject?.absenceThreshold ?? 5;
  const figures = useMemo(() => (stats ? summarize(stats, matrix, threshold) : null), [stats, matrix, threshold]);

  return {
    figures,
    sessions,
    threshold,
    loading: statsQuery.isLoading || matrixQuery.isLoading,
    stats: statsQuery.data ?? null,
    matrix: matrixQuery.data ?? null,
  };
}
