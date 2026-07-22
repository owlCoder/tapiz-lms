import type { FacultyHealthScore, HealthScoreBand, HealthSubScore } from "../../../Domain/dto/analytics/FacultyAnalyticsDto";

/**
 * Composite health-score weights (sum to 1). Tunable — see `computeHealthScore`'s doc comment
 * for rationale. Kept as a module constant (not config) since it's a product/UX decision, not an
 * env-driven tunable.
 */
const HEALTH_SCORE_WEIGHTS = {
  attendance: 0.35,
  grades: 0.30,
  activity: 0.20,
  licenseUtilization: 0.15,
} as const;

export function toNumberSafe(value: unknown): number {
  if (typeof value === "number") return value;
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function bandFor(score: number): HealthScoreBand {
  if (score >= 75) return "green";
  if (score >= 50) return "yellow";
  return "red";
}

export interface HealthScoreRawRows {
  attendance: { attended?: number; possible?: number } | undefined;
  grades: { passed?: number; graded?: number } | undefined;
  assistantActivity: { total?: number; recent?: number } | undefined;
  logCount: { cnt?: number } | undefined;
  license: { subjects_used?: number; max_subjects?: number | null } | undefined;
  /** Window start used for the activity-volume baseline (logged actions/assistant/week). */
  sinceDate: Date;
}

/**
 * Deterministic weighted "Institution Health Score" for a faculty manager's faculty — a single
 * 0-100 number + green/yellow/red band, composed from 4 sub-scores (weights in `HEALTH_SCORE_WEIGHTS`):
 *
 * 1. **Attendance** (35%): faculty-wide average attendance rate — `SUM(attendances) / SUM(enrolledCount
 *    * sessionCount)` across all of the faculty's subjects' sessions created since `sinceDate`. Same
 *    ratio `ReportBaseService`/`AttendanceStatisticsRepository` use per-subject, rolled up faculty-wide.
 *    A faculty with no sessions in the window scores `100` (nothing to be unhealthy about) rather than
 *    `0`, matching how `avgAttendanceRate: null` was previously treated as "no data" elsewhere.
 * 2. **Grades** (30%): faculty-wide pass-rate — for every numeric/formula score column across the
 *    faculty's active score sheets, `passed = value >= (passThreshold ?? maxPoints * 0.51)` (same 51%
 *    fallback as `ScoreDistributionService`), aggregated `passedCells / gradedCells`. No graded cells
 *    yet → scores `100` (same "no data = neutral-positive" convention as attendance).
 * 3. **Activity** (20%): blend of (a) share of active assistants who logged in within the last 14 days
 *    (`assistants.lastLoginAt`) and (b) content-activity volume from `activity_logs` in the window,
 *    normalized against a light per-assistant-per-week baseline (2 logged actions/assistant/week) so a
 *    single active assistant in a small faculty doesn't get unfairly capped. `50/50` blend.
 * 4. **License utilization** (15%): subjects actually created vs. the faculty's licensed `maxSubjects`
 *    seat limit (active license bound to this faculty). Modeled as a band, not a straight percentage,
 *    because utilization is a "using what you pay for" signal, not a "more is better" one: 0-90% maps
 *    linearly to 0-100 (healthy ramp-up), 90-100% stays at 100 (fully using the plan), and further
 *    over-provisioning above the limit is impossible by construction (subject creation is capped by the
 *    limit elsewhere) so it is not modeled here. No active license/limit → neutral `100` (unlimited/no
 *    constraint to violate), not treated as a red flag on its own.
 *
 * All 4 sub-scores are clamped to [0, 100]; the composite is `round(Σ subScore.score * weight)`, banded
 * `green >= 75`, `yellow >= 50`, else `red` (`bandFor`).
 */
export function computeHealthScore(raw: HealthScoreRawRows): FacultyHealthScore {
  // 1. Attendance sub-score.
  const possible = toNumberSafe(raw.attendance?.possible);
  const avgAttendanceRate = possible > 0 ? (toNumberSafe(raw.attendance?.attended) / possible) * 100 : null;
  const attendanceScore = avgAttendanceRate === null ? 100 : Math.min(100, Math.max(0, avgAttendanceRate));

  // 2. Grades sub-score.
  const graded = toNumberSafe(raw.grades?.graded);
  const passRate = graded > 0 ? (toNumberSafe(raw.grades?.passed) / graded) * 100 : null;
  const gradesScore = passRate === null ? 100 : Math.min(100, Math.max(0, passRate));

  // 3. Activity sub-score — 50/50 blend of login recency and content-activity volume.
  const totalAssistants = toNumberSafe(raw.assistantActivity?.total);
  const loginRecencyRate = totalAssistants > 0 ? (toNumberSafe(raw.assistantActivity?.recent) / totalAssistants) * 100 : 100;
  const logCnt = toNumberSafe(raw.logCount?.cnt);
  const weeksInWindow = Math.max(1, raw.sinceDate ? (Date.now() - raw.sinceDate.getTime()) / (7 * 24 * 60 * 60 * 1000) : 1);
  const baselineLogs = Math.max(1, totalAssistants) * 2 * weeksInWindow; // 2 logged actions/assistant/week
  const activityVolumeRate = Math.min(100, (logCnt / baselineLogs) * 100);
  const activityScore = Math.min(100, Math.max(0, loginRecencyRate * 0.5 + activityVolumeRate * 0.5));

  // 4. License utilization sub-score — linear ramp to 100 at 90% usage, flat at 100 above that.
  const subjectsUsed = toNumberSafe(raw.license?.subjects_used);
  const maxSubjects = raw.license?.max_subjects == null ? null : toNumberSafe(raw.license.max_subjects);
  const utilizationRate = maxSubjects && maxSubjects > 0 ? (subjectsUsed / maxSubjects) * 100 : null;
  const licenseScore = utilizationRate === null ? 100 : Math.min(100, Math.max(0, (utilizationRate / 90) * 100));

  const attendance: HealthSubScore = {
    score: round1(attendanceScore),
    weight: HEALTH_SCORE_WEIGHTS.attendance,
    detail: { avgAttendanceRate: avgAttendanceRate === null ? null : round1(avgAttendanceRate) },
  };
  const grades: HealthSubScore = {
    score: round1(gradesScore),
    weight: HEALTH_SCORE_WEIGHTS.grades,
    detail: { passRate: passRate === null ? null : round1(passRate), gradedCells: graded },
  };
  const activity: HealthSubScore = {
    score: round1(activityScore),
    weight: HEALTH_SCORE_WEIGHTS.activity,
    detail: {
      loginRecencyRate: round1(loginRecencyRate),
      activityLogCount: logCnt,
      activeAssistants: totalAssistants,
    },
  };
  const licenseUtilization: HealthSubScore = {
    score: round1(licenseScore),
    weight: HEALTH_SCORE_WEIGHTS.licenseUtilization,
    detail: { subjectsUsed, maxSubjects, utilizationRate: utilizationRate === null ? null : round1(utilizationRate) },
  };

  const composite = Math.round(
    attendance.score * attendance.weight
    + grades.score * grades.weight
    + activity.score * activity.weight
    + licenseUtilization.score * licenseUtilization.weight,
  );

  return {
    score: composite,
    band: bandFor(composite),
    attendance,
    grades,
    activity,
    licenseUtilization,
  };
}
