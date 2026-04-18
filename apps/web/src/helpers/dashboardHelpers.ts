/**
 * @deprecated
 * Fix #4 — domain logic moved to feature layer:
 *   src/features/attendance/attendanceUtils.ts
 *
 * Re-exports kept temporarily so existing imports don't break.
 * Migrate callers and delete this file.
 */
export {
  getPrimaryColor,
  computeStreak,
  buildChartData,
  computeStats,
} from "../features/attendance/attendanceUtils";
