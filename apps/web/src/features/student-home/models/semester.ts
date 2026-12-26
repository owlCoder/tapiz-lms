import type { AcademicCalendarPeriod } from "@tapizlabs/sdk/academic-calendar";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
/** A longer period is a whole year or a mistake in the calendar, not a row of teaching weeks. */
const MAX_WEEKS = 24;

export interface Semester {
  name: string;
  weeks: number;
  /** 1-based; 0 before the first week, `weeks + 1` after the last one. */
  current: number;
  startsAt: Date;
  /** Week in which the following exam period begins, when it starts within the drawn weeks. */
  examWeek: number | null;
}

function weekOf(start: Date, date: Date): number {
  return Math.floor((date.getTime() - start.getTime()) / WEEK_MS) + 1;
}

/**
 * The semester to draw: the teaching period that is running, else the next one, else the last one.
 * Teaching periods are preferred over semester periods, which usually include the exam weeks.
 */
export function currentSemester(periods: AcademicCalendarPeriod[], now: Date): Semester | null {
  const pick = (kind: AcademicCalendarPeriod["kind"]) => {
    const list = periods
      .filter((period) => period.kind === kind)
      .sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt));
    return (
      list.find((period) => Date.parse(period.endsAt) >= now.getTime()) ?? list[list.length - 1] ?? null
    );
  };
  const period = pick("teaching") ?? pick("semester");
  if (!period) return null;

  const startsAt = new Date(period.startsAt);
  const weeks = Math.ceil((Date.parse(period.endsAt) - startsAt.getTime()) / WEEK_MS);
  if (!Number.isFinite(weeks) || weeks < 1 || weeks > MAX_WEEKS) return null;

  const current =
    now < startsAt ? 0 : now.getTime() > Date.parse(period.endsAt) ? weeks + 1 : Math.min(weekOf(startsAt, now), weeks);

  const examWeek = periods
    .filter((entry) => entry.kind === "exam")
    .map((entry) => weekOf(startsAt, new Date(entry.startsAt)))
    .filter((week) => week >= 1 && week <= weeks)
    .sort((a, b) => a - b)[0];

  return { name: period.name, weeks, current, startsAt, examWeek: examWeek ?? null };
}
