import { describe, expect, it } from "vitest";
import { summarize } from "./figures";

const student = (indexNumber: string, count: string) => ({ firstName: "A", lastName: indexNumber, indexNumber, smer: "SI", enrollmentYear: "2026", count });

describe("summarize", () => {
  const stats = {
    totalStudents: 2,
    totalSessions: 4,
    totalAttendances: 5,
    perSession: [{ sessionNumber: "1", count: "2" }, { sessionNumber: "2", count: "1" }],
    perStudent: [student("1", "4"), student("2", "1")],
  };

  it("puts the weakest student first and counts those within the allowed absences", () => {
    const figures = summarize(stats, null, 2);
    expect(figures.students.map((entry) => [entry.name.slice(0, 1), entry.percent, entry.over])).toEqual([["2", 25, true], ["1", 100, false]]);
    expect(figures.inNorm).toBe(1);
    expect(figures.average).toBe(63);
  });

  it("gives sessions and the spread as percentages, so two groups of any size compare", () => {
    const figures = summarize(stats, null, 2);
    expect(figures.perSession).toEqual([{ number: 1, percent: 100 }, { number: 2, percent: 50 }]);
    expect(figures.spread).toEqual([0, 50, 0, 0, 50]);
  });
});
