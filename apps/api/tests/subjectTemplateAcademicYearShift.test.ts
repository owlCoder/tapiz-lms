import { test } from "node:test";
import assert from "node:assert/strict";
import { academicYearShiftDays, shiftTemplateDeadline } from "../src/Application/services/subject/academicYearShift";

test("subject template deadlines shift from the old academic-year start to the new one", () => {
  assert.equal(academicYearShiftDays("2025/2026", "2026/2027"), 365);
  assert.equal(shiftTemplateDeadline(new Date("2026-01-10T12:00:00.000Z"), 365, true)?.toISOString(), "2027-01-10T12:00:00.000Z");
});

test("subject template preserves dates for invalid labels or when shifting is disabled", () => {
  const date = new Date("2026-01-10T12:00:00.000Z");
  assert.equal(academicYearShiftDays("legacy", "2026/2027"), 0);
  assert.equal(shiftTemplateDeadline(date, 365, false), date);
});
