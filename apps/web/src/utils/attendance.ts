// Domain utilities for computing attendance streaks, stats, and chart datasets.
import type { MyAttendance } from "../models/attendance/Attendance";
import type { Subject } from "../models/subjects/Subject";

export function getPrimaryColor(shade: number): string {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(`--color-primary-${shade}`)
      .trim() || "#175e8d"
  );
}

// Streak is computed per session-type so that sessions from other types
// don't break the sequence when a student attends only some types.
export function computeStreak(attendances: MyAttendance[], sessionTypeFilter?: string | null): number {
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
) {
  const attended = attendances.length;
  const missing = totalSessions - attended;

  const doughnut = {
    labels: ["Prisutan", "Izostao"],
    datasets: [
      {
        data: [attended, missing],
        backgroundColor: [p700, "#f3f4f6"],
        borderColor: [p700, "#e5e7eb"],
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
        backgroundColor: allNums.map((n) => (attendedSet.has(n) ? p700 : "#f3f4f6")),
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
) {
  const attended = attendances.length;
  const pct = totalSessions > 0 ? Math.round((attended / totalSessions) * 100) : 0;
  const missing = totalSessions - attended;
  const absenceThreshold = selectedSubject?.absenceThreshold ?? 5;
  const remainingAbsences = Math.max(0, absenceThreshold - missing);
  const meetsRequirement = missing <= absenceThreshold;
  const needed = Math.max(0, missing - absenceThreshold);
  const streak = computeStreak(attendances, sessionTypeFilter);

  return {
    attended,
    pct,
    missing,
    absenceThreshold,
    remainingAbsences,
    meetsRequirement,
    needed,
    streak,
  };
}
