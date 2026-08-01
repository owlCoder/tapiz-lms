import { describe, expect, it } from "vitest";
import type { TimetableEntryDto } from "@tapizlabs/sdk/timetable";
import {
  calculateTimetableTimeBounds,
  layoutTimetableDay,
  TEACHING_DAY_END_MIN,
  TEACHING_DAY_START_MIN,
} from "./timetableWeekLayout";

function term(id: number, startTime: string, endTime: string): TimetableEntryDto {
  return { id, startTime, endTime } as TimetableEntryDto;
}

describe("calculateTimetableTimeBounds", () => {
  it("keeps one hour of context and an eight-hour minimum window", () => {
    expect(calculateTimetableTimeBounds([term(1, "11:15", "17:00")])).toEqual({
      start: 10 * 60,
      end: 18 * 60,
    });
  });

  it("never crops the solver teaching window boundaries", () => {
    expect(calculateTimetableTimeBounds([term(1, "07:00", "22:00")])).toEqual({
      start: TEACHING_DAY_START_MIN,
      end: TEACHING_DAY_END_MIN,
    });
  });
});

describe("layoutTimetableDay", () => {
  it("puts overlapping terms side-by-side and reuses a free column", () => {
    const result = layoutTimetableDay([
      term(1, "08:00", "10:00"),
      term(2, "08:30", "09:30"),
      term(3, "10:00", "11:00"),
    ]);

    expect(result.map(({ entry, column, columnCount }) => [entry.id, column, columnCount])).toEqual([
      [1, 0, 2],
      [2, 1, 2],
      [3, 0, 1],
    ]);
  });
});
