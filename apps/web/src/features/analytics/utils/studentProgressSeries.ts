// Pure data-shaping helpers for the per-student progress dashboard.
// Builds an over-time attendance trajectory for a single student from the
// already-fetched attendance matrix + session list. No network access.
import type { AttendanceMatrixRow } from "../../../shared/models/AttendanceStats";
import type { Session } from "../../../shared/models/Session";

/** One point on the student's attendance trajectory (one per held session). */
export interface StudentProgressPoint {
  sessionId: number;
  sessionNumber: number;
  sessionType: string;
  wasPresent: boolean;
  /** Running number of attended sessions up to and including this one. */
  cumulativePresent: number;
  /** Running attendance rate (%) up to and including this one. */
  cumulativeRate: number;
}

/** Aggregate summary of a student's attendance across the given sessions. */
export interface StudentProgressSummary {
  present: number;
  absent: number;
  total: number;
  /** Attendance rate (%) rounded to the nearest integer. */
  rate: number;
}

/**
 * Build the cumulative attendance trajectory for a single student.
 * Sessions are sorted by sessionNumber; each point carries the running
 * attended count and running attendance rate (%) so a line chart can show
 * how the student's standing evolves over time.
 */
export function buildAttendanceProgressSeries(
  matrixRow: AttendanceMatrixRow | undefined,
  sessions: Session[],
): StudentProgressPoint[] {
  if (!matrixRow || sessions.length === 0) return [];

  const sorted = [...sessions].sort((a, b) => a.sessionNumber - b.sessionNumber);
  const points: StudentProgressPoint[] = [];
  let cumulativePresent = 0;

  sorted.forEach((session, index) => {
    const wasPresent = Boolean(matrixRow.sessions[session.id]);
    if (wasPresent) cumulativePresent += 1;
    const seen = index + 1;
    points.push({
      sessionId: session.id,
      sessionNumber: session.sessionNumber,
      sessionType: session.sessionType,
      wasPresent,
      cumulativePresent,
      cumulativeRate: Math.round((cumulativePresent / seen) * 100),
    });
  });

  return points;
}

/** Summarise present/absent/total/rate for a student across the given sessions. */
export function summarizeAttendanceProgress(
  matrixRow: AttendanceMatrixRow | undefined,
  sessions: Session[],
): StudentProgressSummary {
  const total = sessions.length;
  if (!matrixRow || total === 0) return { present: 0, absent: 0, total: 0, rate: 0 };

  const present = sessions.filter((s) => matrixRow.sessions[s.id]).length;
  const absent = total - present;
  return { present, absent, total, rate: Math.round((present / total) * 100) };
}
