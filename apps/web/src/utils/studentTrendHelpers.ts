// Helpers for student trend page.
import type { AttendanceMatrix } from "../models/attendance/AttendanceStats";
import type { Session } from "../models/sessions/Session";

type MatrixRow = AttendanceMatrix["rows"][number];

/**
 * Compute present/total counts for a given set of sessions (may be filtered by type).
 * When filteredSessions is the full list this equals matrix.totalSessions / matrixRow.totalCount.
 */
export function computeFilteredStats(
  matrixRow: MatrixRow,
  filteredSessions: Session[],
): { present: number; total: number } {
  const total = filteredSessions.length;
  const present = filteredSessions.filter((s) => matrixRow.sessions[s.id]).length;
  return { present, total };
}

export function getStudentRow(
  stats: { perStudent: { indexNumber: string | number; count: string }[] },
  indexNumber: string,
) {
  return stats.perStudent.find((s) => String(s.indexNumber) === String(indexNumber));
}

export function getStudentMatrix(matrix: AttendanceMatrix, indexNumber: string) {
  return matrix.rows.find((r: MatrixRow) => String(r.indexNumber) === String(indexNumber));
}

/** Group session attendance into buckets of BUCKET_SIZE sessions each. */
export function buildWeeklyBuckets(
  matrixRow: MatrixRow | undefined,
  sessions: Session[],
  bucketSize = 4,
): { label: string; present: number; total: number }[] {
  if (!matrixRow || sessions.length === 0) return [];

  const sorted = [...sessions].sort((a, b) => a.sessionNumber - b.sessionNumber);
  const buckets: { label: string; present: number; total: number }[] = [];

  for (let i = 0; i < sorted.length; i += bucketSize) {
    const chunk = sorted.slice(i, i + bucketSize);
    const present = chunk.filter((s) => matrixRow.sessions[s.id]).length;
    const startNum = chunk[0].sessionNumber;
    const endNum = chunk[chunk.length - 1].sessionNumber;
    buckets.push({
      label: startNum === endNum ? `T${startNum}` : `T${startNum}–${endNum}`,
      present,
      total: chunk.length,
    });
  }
  return buckets;
}
