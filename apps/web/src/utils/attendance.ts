// Domain utilities for computing attendance streaks, stats, and chart datasets.
import type { MyAttendance } from "../shared/models/Attendance";
import { getPrimary, getCssVar } from "./theme";
import type { Subject } from "../shared/models/Subject";

export function getPrimaryColor(shade: number): string {
  return getPrimary(shade);
}

// Streak is computed per session-type so that sessions from other types
// don't break the sequence when a student attends only some types.
function computeStreak(attendances: MyAttendance[], sessionTypeFilter?: string | null): number {
  if (!attendances.length) return 0;
  const filtered = sessionTypeFilter
    ? attendances.filter(a => a.session.sessionType === sessionTypeFilter)
    : attendances;
  if (!filtered.length) return 0;
  const sorted = [...filtered].sort(
    (a, b) => b.session.sessionNumber - a.session.sessionNumber,
  );
  let s = 0;
  let expected = sorted[0].session.sessionNumber;
  for (const a of sorted) {
    if (a.session.sessionNumber === expected) {
      s++;
      expected--;
    } else break;
  }
  return s;
}

export function buildChartData(
  attendances: MyAttendance[],
  totalSessions: number,
  p700: string,
  labels?: [string, string],
) {
  const attended = attendances.length;
  const missing = totalSessions - attended;

  const absentColor = getCssVar("--color-ink-500");

  const doughnut = {
    labels: labels ?? ["Prisutan", "Izostao"],
    datasets: [
      {
        data: [attended, missing],
        backgroundColor: [p700, absentColor],
        borderColor: [p700, absentColor],
        borderWidth: 1,
      },
    ],
  };

  const allNums = Array.from({ length: totalSessions }, (_, i) => i + 1);
  const attendedSet = new Set(attendances.map((a) => a.session.sessionNumber));

  const bar = {
    labels: allNums.map((n) => `T${n}`),
    datasets: [
      {
        label: "Prisustvo",
        data: allNums.map((n) => (attendedSet.has(n) ? 1 : 0)),
        backgroundColor: allNums.map((n) => (attendedSet.has(n) ? p700 : absentColor)),
        borderRadius: 4,
        borderSkipped: false as const,
      },
    ],
  };

  return { doughnut, bar };
}

export function computeStats(
  attendances: MyAttendance[],
  totalSessions: number,
  selectedSubject: Subject | null,
  sessionTypeFilter?: string | null,
  sessionTypeLimits?: Record<string, number>,
) {
  const attended = attendances.length;
  const pct = totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 0;
  const missing = totalSessions - attended;
  const limits = sessionTypeLimits ?? selectedSubject?.sessionTypeLimits ?? {};
  const typeLimit = sessionTypeFilter ? limits[sessionTypeFilter] : undefined;
  const absenceThreshold = (typeLimit != null && typeLimit > 0) ? typeLimit : (selectedSubject?.absenceThreshold ?? 5);
  const remainingAbsences = Math.max(0, absenceThreshold - missing);
  const meetsRequirement = missing <= absenceThreshold;
  const needed = Math.max(0, missing - absenceThreshold);
  const streak = computeStreak(attendances, sessionTypeFilter);
  const examEligibility = computeExamEligibility(missing, totalSessions, selectedSubject?.minAttendancePct ?? null);

  return {
    attended,
    pct,
    missing,
    absenceThreshold,
    remainingAbsences,
    meetsRequirement,
    needed,
    streak,
    examEligibility,
  };
}

export interface ExamEligibilityStats {
  minAttendancePct: number;
  /** Max total absences allowed while still meeting minAttendancePct (floor — a session missed beyond this drops below the threshold). */
  maxAbsencesAllowed: number;
  /** How many more sessions the student can still miss and remain eligible (0 if already ineligible). */
  remainingAbsences: number;
  /** True once missing another session would (or already did) drop attendance below minAttendancePct. */
  isEligible: boolean;
}

/**
 * Computes exam-eligibility "attendance cost" from a subject's optional minAttendancePct rule.
 * Returns null when the subject has no rule configured (most subjects) or there are no sessions yet.
 * maxAbsencesAllowed is floored: floor(totalSessions * (1 - minAttendancePct/100)) is the largest
 * absence count that still keeps attended/totalSessions >= minAttendancePct/100.
 */
export function computeExamEligibility(
  missing: number,
  totalSessions: number,
  minAttendancePct: number | null,
): ExamEligibilityStats | null {
  if (minAttendancePct == null || totalSessions <= 0) return null;
  const maxAbsencesAllowed = Math.floor(totalSessions * (1 - minAttendancePct / 100));
  const remainingAbsences = Math.max(0, maxAbsencesAllowed - missing);
  const isEligible = missing <= maxAbsencesAllowed;
  return { minAttendancePct, maxAbsencesAllowed, remainingAbsences, isEligible };
}
