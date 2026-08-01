import type { TimetableEntryDto } from "@tapizlabs/sdk/timetable";

/** Hard limits accepted by the timetable solver and entry form. */
export const TEACHING_DAY_START_MIN = 7 * 60;
export const TEACHING_DAY_END_MIN = 22 * 60;

export function timetableTimeToMinutes(time: string): number {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
}

export interface TimetableTimeBounds {
  start: number;
  end: number;
}

/**
 * Keep the week comparable across all days while removing hours of empty canvas. One hour of
 * context remains on each side, and a quiet week still gets an eight-hour reading window.
 */
export function calculateTimetableTimeBounds(entries: TimetableEntryDto[]): TimetableTimeBounds {
  if (entries.length === 0) {
    return { start: TEACHING_DAY_START_MIN, end: TEACHING_DAY_END_MIN };
  }

  let firstStart = TEACHING_DAY_END_MIN;
  let lastEnd = TEACHING_DAY_START_MIN;
  for (const entry of entries) {
    firstStart = Math.min(firstStart, timetableTimeToMinutes(entry.startTime));
    lastEnd = Math.max(lastEnd, timetableTimeToMinutes(entry.endTime));
  }

  const start = Math.max(TEACHING_DAY_START_MIN, Math.floor(firstStart / 60) * 60 - 60);
  const contentEnd = Math.min(TEACHING_DAY_END_MIN, Math.ceil(lastEnd / 60) * 60 + 60);
  const end = Math.min(TEACHING_DAY_END_MIN, Math.max(contentEnd, start + 8 * 60));

  return { start, end };
}

export interface PositionedTimetableEntry {
  entry: TimetableEntryDto;
  column: number;
  columnCount: number;
}

/** Place simultaneous terms side-by-side instead of allowing one to hide another. */
export function layoutTimetableDay(entries: TimetableEntryDto[]): PositionedTimetableEntry[] {
  const sorted = [...entries].sort(
    (a, b) => timetableTimeToMinutes(a.startTime) - timetableTimeToMinutes(b.startTime),
  );
  const columnEndTimes: number[] = [];
  const placed: { entry: TimetableEntryDto; column: number }[] = [];

  for (const entry of sorted) {
    const start = timetableTimeToMinutes(entry.startTime);
    let column = columnEndTimes.findIndex((end) => end <= start);
    if (column === -1) {
      column = columnEndTimes.length;
      columnEndTimes.push(0);
    }
    columnEndTimes[column] = timetableTimeToMinutes(entry.endTime);
    placed.push({ entry, column });
  }

  return placed.map(({ entry, column }) => {
    const start = timetableTimeToMinutes(entry.startTime);
    const end = timetableTimeToMinutes(entry.endTime);
    const overlapping = placed.filter(
      (candidate) =>
        timetableTimeToMinutes(candidate.entry.startTime) < end &&
        timetableTimeToMinutes(candidate.entry.endTime) > start,
    );
    const columnCount = Math.max(...overlapping.map((candidate) => candidate.column + 1));
    return { entry, column, columnCount };
  });
}
