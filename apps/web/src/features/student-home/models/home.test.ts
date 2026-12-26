import { describe, expect, it } from "vitest";
import type { AcademicCalendarPeriod } from "@tapizlabs/sdk/academic-calendar";
import type { AgendaItemDto } from "@tapizlabs/sdk/contracts";
import { currentSemester } from "./semester";
import { nextDeadline, upcomingDeadlines } from "./deadlines";

const period = (kind: AcademicCalendarPeriod["kind"], startsAt: string, endsAt: string) =>
  ({ id: 1, kind, name: "Zimski semestar", startsAt, endsAt }) as AcademicCalendarPeriod;

describe("currentSemester", () => {
  const teaching = period("teaching", "2026-10-05T00:00:00Z", "2027-01-17T23:59:00Z");

  it("counts the running teaching week", () => {
    expect(currentSemester([teaching], new Date("2026-12-26T12:00:00Z"))).toMatchObject({ weeks: 15, current: 12 });
  });

  it("marks the time before and after teaching", () => {
    expect(currentSemester([teaching], new Date("2026-09-30T00:00:00Z"))?.current).toBe(0);
    expect(currentSemester([teaching], new Date("2027-02-01T00:00:00Z"))?.current).toBe(16);
  });

  it("draws nothing without a teaching or semester period", () => {
    expect(currentSemester([period("holiday", "2026-12-31T00:00:00Z", "2027-01-08T00:00:00Z")], new Date())).toBeNull();
  });

  it("points at the week an exam period begins in", () => {
    const exam = period("exam", "2027-01-12T00:00:00Z", "2027-02-06T00:00:00Z");
    expect(currentSemester([teaching, exam], new Date("2026-12-26T12:00:00Z"))?.examWeek).toBe(15);
  });
});

describe("upcomingDeadlines", () => {
  const item = (patch: Partial<AgendaItemDto>) =>
    ({ id: "x", kind: "quiz", status: "open", startsAt: "2026-12-20T08:00:00Z", endsAt: null, ...patch }) as AgendaItemDto;
  const now = new Date("2026-12-26T12:00:00Z");

  it("orders tasks by when they close and drops finished ones", () => {
    const list = upcomingDeadlines(
      [
        item({ id: "late", endsAt: "2026-12-30T23:00:00Z" }),
        item({ id: "soon", endsAt: "2026-12-27T23:00:00Z" }),
        item({ id: "gone", status: "closed", endsAt: "2026-12-28T23:00:00Z" }),
        item({ id: "lecture", kind: "lecture", startsAt: "2026-12-29T10:00:00Z" }),
        item({ id: "past", kind: "exam", startsAt: "2026-12-01T10:00:00Z" }),
      ],
      now,
    );
    expect(list.map((entry) => entry.item.id)).toEqual(["soon", "late"]);
  });

  it("puts unfinished work forward as the next thing to do", () => {
    const list = upcomingDeadlines(
      [item({ id: "done", status: "submitted", endsAt: "2026-12-27T00:00:00Z" }), item({ id: "todo", endsAt: "2026-12-28T00:00:00Z" })],
      now,
    );
    expect(nextDeadline(list)?.item.id).toBe("todo");
  });
});
