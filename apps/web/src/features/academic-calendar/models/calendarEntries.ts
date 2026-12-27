import type {
  AcademicCalendarBlackout,
  AcademicCalendarCategory,
  AcademicCalendarData,
  AcademicCalendarPeriod,
  AcademicPeriodKind,
} from "../types";

export interface CalendarEntry {
  id: string;
  kind: AcademicPeriodKind;
  /** The legend category the entry is filed under. */
  categoryKey: string;
  title: string;
  /** First and last day, both "2027-01-12". */
  from: string;
  to: string;
  period?: AcademicCalendarPeriod;
  blackout?: AcademicCalendarBlackout;
}

/** Colour of a kind when the faculty has not set its own legend. */
export const KIND_COLORS: Record<AcademicPeriodKind, string> = {
  semester: "#2F6FBA",
  teaching: "#2CA58D",
  non_working: "#D64550",
  make_up: "#E5A93D",
  exam: "#6C5CE7",
  important: "#168AAD",
  term: "#2CA58D",
  enrollment: "#168AAD",
  holiday: "#D64550",
  custom: "#64748B",
};

/** What wins the colour of a day that belongs to more than one entry. */
const PRIORITY: AcademicPeriodKind[] = [
  "non_working",
  "exam",
  "make_up",
  "important",
  "teaching",
  "semester",
];

function normalizedKind(kind: AcademicPeriodKind): AcademicPeriodKind {
  if (kind === "term") return "teaching";
  if (kind === "enrollment" || kind === "custom") return "important";
  if (kind === "holiday") return "non_working";
  return kind;
}

export function isoDay(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/** All periods and non-working days, in the order they start. */
export function calendarEntries(data: AcademicCalendarData | null): CalendarEntry[] {
  const periods = (data?.periods ?? []).map((period) => ({
    id: `period-${period.id}`,
    kind: normalizedKind(period.kind),
    categoryKey: period.categoryKey ?? period.kind,
    title: period.name,
    from: isoDay(period.startsAt),
    to: isoDay(period.endsAt),
    period,
  }));
  const blackouts = (data?.blackouts ?? []).map((blackout) => ({
    id: `blackout-${blackout.id}`,
    kind: "non_working" as const,
    categoryKey: "non_working",
    title: blackout.name,
    from: isoDay(blackout.startsAt),
    to: isoDay(blackout.endsAt),
    blackout,
  }));
  return [...periods, ...blackouts].sort((a, b) => a.from.localeCompare(b.from) || a.to.localeCompare(b.to));
}

/** Entries covering a day; a semester only shows when nothing more precise does. */
export function entriesOnDay(entries: CalendarEntry[], day: string): CalendarEntry[] {
  const all = entries
    .filter((entry) => day >= entry.from && day <= entry.to)
    .sort((a, b) => PRIORITY.indexOf(a.kind) - PRIORITY.indexOf(b.kind));
  const precise = all.filter((entry) => entry.kind !== "semester");
  return precise.length > 0 ? precise : all;
}

export function entryColor(entry: CalendarEntry, categories: AcademicCalendarCategory[]): string {
  return categories.find((category) => category.key === entry.categoryKey)?.color || KIND_COLORS[entry.kind];
}

export interface CalendarMonthRef {
  year: number;
  month: number;
}

/** September to August, plus later months that already have an entry. */
export function academicMonths(academicYear: string, entries: CalendarEntry[]): CalendarMonthRef[] {
  const start = Number(academicYear.slice(0, 4)) || new Date().getFullYear();
  const lastDay = entries.reduce((latest, entry) => (entry.to > latest ? entry.to : latest), `${start + 1}-08-31`);
  const months: CalendarMonthRef[] = [];
  for (let offset = 0; offset < 14; offset += 1) {
    const first = new Date(start, 8 + offset, 1, 12);
    if (offset >= 12 && isoDay(first) > lastDay) break;
    months.push({ year: first.getFullYear(), month: first.getMonth() });
  }
  return months;
}

export function shiftAcademicYear(value: string, amount: number): string {
  const start = (Number(value.slice(0, 4)) || new Date().getFullYear()) + amount;
  return `${start}/${start + 1}`;
}
