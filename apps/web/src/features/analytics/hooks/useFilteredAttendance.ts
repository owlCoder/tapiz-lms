import { useMemo } from "react";
import { resolveTotalStudents } from "../../../utils/math";
import type { AttendanceMatrix, AttendanceStats } from "../../../shared/models/AttendanceStats";
import type { SessionType } from "../../../constants/SessionTypes";

interface FilterableSession {
  id: number;
  sessionNumber: number;
  sessionType: string;
}

/** Narrows the attendance figures to one kind of session; without a kind they pass through unchanged. */
export function useFilteredAttendance(
  stats: AttendanceStats | undefined,
  matrix: AttendanceMatrix | undefined,
  sessions: FilterableSession[],
  type: SessionType | null,
): { stats: AttendanceStats | null; matrix: AttendanceMatrix | null } {
  return useMemo(() => {
    if (!stats || !matrix) return { stats: null, matrix: null };
    if (!type) return { stats, matrix };

    const ofType = sessions.filter((s) => s.sessionType === type);
    if (ofType.length === 0) return { stats: null, matrix: null };

    const perNumber = new Map<number, number>();
    for (const session of ofType) {
      const present = matrix.rows.filter((row) => row.sessions[session.id]).length;
      perNumber.set(session.sessionNumber, (perNumber.get(session.sessionNumber) ?? 0) + present);
    }
    const perSession = [...perNumber.entries()]
      .sort(([a], [b]) => a - b)
      .map(([sessionNumber, count]) => ({ sessionNumber: String(sessionNumber), count: String(count) }));

    const perIndex = new Map(matrix.rows.map((row) => [row.indexNumber, ofType.filter((s) => row.sessions[s.id]).length]));
    const perStudent = stats.perStudent.map((s) => ({ ...s, count: String(perIndex.get(s.indexNumber) ?? 0) }));

    return {
      stats: {
        ...stats,
        totalStudents: resolveTotalStudents(stats.totalStudents),
        totalSessions: perSession.length,
        totalAttendances: perStudent.reduce((sum, s) => sum + parseInt(s.count), 0),
        perSession,
        perStudent,
      },
      matrix: {
        ...matrix,
        totalSessions: perSession.length,
        rows: matrix.rows.map((row) => ({ ...row, totalCount: perIndex.get(row.indexNumber) ?? 0 })),
      },
    };
  }, [stats, matrix, sessions, type]);
}
