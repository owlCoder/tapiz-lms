import type { RoomType } from "../../../../Domain/dto/resourceBooking/ResourceBookingDto";
import type { TimetableSessionType } from "../../../../Domain/dto/timetable/TimetableDto";

/**
 * The scheduling rules from Pravilnik o izradi rasporeda (FTN), in one place. These were previously
 * duplicated across `candidateGeneration.ts`, `HighsTimetableOptimizer.ts` and
 * `workloadExpansion.ts`; a cap that disagrees between the model and its diagnostics produces the
 * worst possible failure mode (the solver refuses a schedule the diagnostics call fine).
 */

/**
 * Max teaching hours per day for a single student group — Član 4, tačka 3:
 * "Студенти могу имати највише 8 часова наставе у једном дану".
 *
 * Counted in SCHOOL hours (časovi, 45 min each), NOT clock hours. The distinction is not cosmetic:
 * a 3-school-hour block runs 165 minutes = 2.75 clock hours, so a clock-hour reading admits only 2
 * such blocks per day (5.5h) where the Pravilnik admits 2 (6 časova) — and for 2-hour blocks the
 * two readings coincide (4/day), which is why the discrepancy stayed invisible in testing.
 */
export const MAX_DAILY_SCHOOL_HOURS_PER_GROUP = 8;

/** One school hour ("čas") is 45 minutes. */
export const SCHOOL_HOUR_MINUTES = 45;

/** Break inserted between consecutive school hours of the same block — Član 4, tačka 4. */
export const BREAK_MINUTES = 15;

/**
 * Max students per exercise group — Član 4, tačke 8/11/12: auditorne vežbe do 32 studenta po
 * izvođaču, računarske/laboratorijske do 16. Lectures are never split (Član 4.9/4.10: predavanje se
 * drži za sve grupe zajedno, "SVI").
 */
export const MAX_GROUP_SIZE: Partial<Record<TimetableSessionType, number>> = {
  exercise_auditory: 32,
  exercise_computer: 16,
};

/**
 * Per-session-type group sizes for one study program. The Pravilnik caps above are a legal *ceiling*,
 * not the size programs actually use: FTN's published PR/PSI schedules run 9 exercise groups over a
 * ~150-student year (≈16-18 per group), while smaller programs form groups of ~10. Splitting a
 * 150-student year purely by the 32-student cap yields 5 groups, which is a schedule no FTN
 * department would recognize.
 *
 * A value here is clamped to `MAX_GROUP_SIZE` by `effectiveGroupSize` — a program may schedule
 * *smaller* groups than the Pravilnik allows, never larger.
 */
export type ProgramGroupSizes = Partial<Record<TimetableSessionType, number>>;

/**
 * Preferred group size for `sessionType` under an optional per-program override, clamped to the
 * Pravilnik ceiling. Returns `undefined` for session types that are never split (lectures are held
 * for the whole cohort, Član 4.9/4.10).
 */
export function effectiveGroupSize(
  sessionType: TimetableSessionType,
  overrides?: ProgramGroupSizes,
): number | undefined {
  const cap = MAX_GROUP_SIZE[sessionType];
  if (cap == null) return undefined;
  const preferred = overrides?.[sessionType];
  if (preferred == null || preferred <= 0) return cap;
  return Math.min(preferred, cap);
}

/** Room types considered compatible with each `sessionType`. */
export const COMPATIBLE_ROOM_TYPES: Record<string, RoomType[]> = {
  lecture: ["lecture_hall", "classroom"],
  exercise_computer: ["lab"],
  exercise_auditory: ["classroom", "lecture_hall"],
  other: ["classroom", "lecture_hall", "lab", "office", "defense_hall"],
};

/**
 * Real duration of a block of `schoolHours` consecutive school hours: hours x 45min, with a
 * 15-minute break between each pair (Član 4.4). Reproduces the durations in FTN's published
 * schedules — 1h=45min (07:00-07:45), 2h=105min (13:15-15:00), 3h=165min (08:15-11:00),
 * 4h=225min (15:15-19:00) — rather than a flat 90-minute block for everything.
 */
export function schoolHoursToMinutes(schoolHours: number): number {
  const hours = Math.max(1, Math.floor(schoolHours));
  return hours * SCHOOL_HOUR_MINUTES + (hours - 1) * BREAK_MINUTES;
}

/**
 * Inverse of `schoolHoursToMinutes` — recovers a slot's school-hour count from its wall-clock
 * length. The daily cap is charged in school hours, but a `SolverSlot` only carries start/end
 * times, so the model needs this to weight its per-day constraint correctly.
 */
export function minutesToSchoolHours(minutes: number): number {
  return Math.max(1, Math.round((minutes + BREAK_MINUTES) / (SCHOOL_HOUR_MINUTES + BREAK_MINUTES)));
}
