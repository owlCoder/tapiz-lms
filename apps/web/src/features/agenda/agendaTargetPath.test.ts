import { describe, expect, it } from "vitest";
import { agendaDashboardFocus, agendaTargetPath } from "./agendaTargetPath";

const item = (type: "quiz" | "practical" | "form" | "exam" | "office_hours" | "lecture" | "timetable") => ({ id: `${type}:4`, kind: type, title: type, subjectId: 2, subjectName: "Subject", startsAt: "2026-01-01T10:00:00Z", endsAt: null, status: "upcoming", location: null, target: { type, entityId: 4, subjectId: 2 } }) as any;
describe("agenda target paths", () => {
  it("allow-lists every agenda kind", () => {
    expect(agendaTargetPath(item("quiz"))).toBe("/dashboard/quiz/4");
    expect(agendaTargetPath(item("practical"))).toContain("activityId=4"); expect(agendaTargetPath(item("form"))).toContain("formId=4");
    expect(agendaTargetPath(item("exam"))).toContain("examId=4"); expect(agendaTargetPath(item("office_hours"))).toContain("officeHoursSlotId=4");
    expect(agendaTargetPath(item("lecture"))).toContain("/dashboard/agenda?item="); expect(agendaTargetPath(item("timetable"))).toContain("/dashboard/agenda?item=");
  });
  it("round-trips only safe typed dashboard focus", () => {
    expect(agendaDashboardFocus(new URLSearchParams("subjectId=2&tab=forms&formId=4"))).toMatchObject({ subjectId: 2, tab: "forms", formId: 4 });
    expect(agendaDashboardFocus(new URLSearchParams("subjectId=2&tab=forms&formId=0"))).toBeNull();
  });
});
