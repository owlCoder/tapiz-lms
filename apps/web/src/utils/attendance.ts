// Domain utilities for computing attendance streaks, stats, and chart datasets.
import type { MyAttendance } from "../shared/models/Attendance";
import { getPrimary, getCssVar } from "./theme";
import type { Subject } from "../shared/models/Subject";
import { ALL_SESSION_TYPES, type SessionType } from "../constants/SessionTypes";

export function getPrimaryColor(shade: number): string {
  return getPrimary(shade);
}

// Evaluate the latest held terms, including absences. Looking only at attendance
// records would keep showing a streak even after the student missed the latest class.
function computeStreak(attendances: MyAttendance[], sessionNumbers: ReadonlySet<number>): number {
  const attended = new Set(attendances.map(attendance => attendance.session.sessionNumber));
  let streak = 0;
  for (const number of [...sessionNumbers].sort((a, b) => b - a)) {
    if (!attended.has(number)) break;
    streak++;
  }
  return streak;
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
  sessionNumbers: ReadonlySet<number> = new Set(attendances.map(attendance => attendance.session.sessionNumber)),
) {
  const attended = attendances.length;
  const pct = totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 0;
  const missing = totalSessions - attended;
  const limits = selectedSubject?.sessionTypeLimits ?? {};
  const typeLimit = sessionTypeFilter ? limits[sessionTypeFilter] : undefined;
  const absenceThreshold = (typeLimit != null && typeLimit >= 0) ? typeLimit : (selectedSubject?.absenceThreshold ?? 5);
  const remainingAbsences = Math.max(0, absenceThreshold - missing);
  const meetsRequirement = missing <= absenceThreshold;
  const needed = Math.max(0, missing - absenceThreshold);
  const streak = computeStreak(attendances, sessionNumbers);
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

/** Held terms and the student's stats for every session type the subject has had. */
export function attendanceByType(
  attendances: MyAttendance[],
  sessions: ReadonlyArray<{ sessionType: string; sessionNumber: number }>,
  subject: Subject | null,
) {
  // A term may have several realizations (different assistants/groups/days).
  // Attending any realization satisfies that term; the others are not absences.
  const termsByType = new Map<string, Set<number>>();
  for (const session of sessions) {
    const terms = termsByType.get(session.sessionType) ?? new Set<number>();
    terms.add(session.sessionNumber);
    termsByType.set(session.sessionType, terms);
  }
  return ALL_SESSION_TYPES.filter((type): type is SessionType => termsByType.has(type)).map((type) => {
    const terms = termsByType.get(type)!;
    const typed = [...new Map(attendances
      .filter((attendance) => attendance.session.sessionType === type && terms.has(attendance.session.sessionNumber))
      .map((attendance) => [attendance.session.sessionNumber, attendance])).values()];
    return { type, attendances: typed, totalSessions: terms.size, ...computeStats(typed, terms.size, subject, type, terms) };
  });
}

export interface ExamEligibilityStats {
  minAttendancePct: number;
  /** Max total absences allowed while still meeting minAttendancePct (floor - a session missed beyond this drops below the threshold). */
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
  const maxAbsencesAllowed = totalSessions - Math.ceil(totalSessions * minAttendancePct / 100);
  const remainingAbsences = Math.max(0, maxAbsencesAllowed - missing);
  const isEligible = missing <= maxAbsencesAllowed;
  return { minAttendancePct, maxAbsencesAllowed, remainingAbsences, isEligible };
}
