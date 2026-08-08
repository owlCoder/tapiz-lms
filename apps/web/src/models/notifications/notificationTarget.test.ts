import { describe, expect, it } from "vitest";
import { notificationTargetFocus, notificationTargetPath } from "./notificationTarget";

describe("notificationTargetPath", () => {
  it("maps each structured target to a known internal student route", () => {
    expect(notificationTargetPath({ target: { type: "grade", id: 7 }, subject: { id: 3, name: "Math", code: "M" } }))
      .toBe("/dashboard/grades?sheetId=7&subjectId=3");
    expect(notificationTargetPath({ target: { type: "assignment", id: 7 } }))
      .toBe("/dashboard?activityId=7");
    expect(notificationTargetPath({ target: { type: "office_hour", id: 7 } }))
      .toBe("/dashboard?officeHoursSlotId=7");
    expect(notificationTargetPath({ target: { type: "exam", id: 7 } }))
      .toBe("/dashboard?examId=7");
  });

  it("does not create a navigation target when none was supplied", () => {
    expect(notificationTargetPath({ target: null })).toBeNull();
  });

  it("accepts only positive known target query parameters", () => {
    expect(notificationTargetFocus(new URLSearchParams("sheetId=7&subjectId=3")))
      .toEqual({ type: "grade", id: 7, subjectId: 3 });
    expect(notificationTargetFocus(new URLSearchParams("sheetId=7&url=https://example.test")))
      .toEqual({ type: "grade", id: 7, subjectId: null });
    expect(notificationTargetFocus(new URLSearchParams("sheetId=0"))).toBeNull();
    expect(notificationTargetFocus(new URLSearchParams("url=https://example.test"))).toBeNull();
  });
});
