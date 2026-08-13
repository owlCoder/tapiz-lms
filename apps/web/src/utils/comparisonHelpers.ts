// Utility helpers shared across SubjectComparisonPage components.
import type { AttendanceStats } from "../shared/models/AttendanceStats";
import { pct } from "./math";
import { getPrimary } from "./theme";

export function getDefaultPrimaryColor(): string {
  return getPrimary(600);
}

export function resolveEnrolled(stats: AttendanceStats): number {
  if (Array.isArray(stats.totalStudents) && stats.totalStudents.length > 0) {
    const first = stats.totalStudents[0];
    return Number((first as { count: string })?.count ?? 0);
  }
  if (typeof stats.totalStudents === "number") return stats.totalStudents;
  return 0;
}

export function calcAvgAttendance(stats: AttendanceStats): number {
  if (stats.totalSessions === 0 || stats.perStudent.length === 0) return 0;
  const total = stats.perStudent.reduce((s, st) => s + parseInt(st.count), 0);
  return pct(total / stats.perStudent.length, stats.totalSessions);
}

export function calcAtRiskCount(stats: AttendanceStats, threshold: number): number {
  return stats.perStudent.filter(
    (s) => stats.totalSessions - parseInt(s.count) > threshold,
  ).length;
}
