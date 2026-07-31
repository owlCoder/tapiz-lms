import { test } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";

import { pdfGroupLabel, groupNumber } from "../src/Application/services/timetable/pdfGroupLabel";
import { ALL_GROUPS_MARKER } from "../src/Domain/services/timetable/ITimetableService";

test("groupNumber: strips the group-word prefix in either script", () => {
  assert.equal(groupNumber("Grupa 3"), "3");
  assert.equal(groupNumber("Група 12"), "12");
  assert.equal(groupNumber("G7"), "7");
  assert.equal(groupNumber("  4 "), "4");
});

test("groupNumber: keeps a name that is not a plain group number verbatim", () => {
  // "Stari studenti" and "Opredeljeni" appear in the official schedules and must survive intact.
  assert.equal(groupNumber("Опредељени"), "Опредељени");
  assert.equal(groupNumber("Стари студ.(1-16)"), "Стари студ.(1-16)");
});

test("a lecture is the whole cohort even when it links to a named cohort group", () => {
  // Generated lectures point at the cohort group; printing its name in full would fill the column
  // with "ПР 2025/26 - 3. семестар (СВИ)" instead of the marker the PDF renders as "СВИ".
  assert.equal(pdfGroupLabel({
    sessionType: "lecture",
    groupLabel: "",
    structuredGroupName: "ПР 2025/26 - 3. семестар (СВИ)",
  }), ALL_GROUPS_MARKER);
});

test("a merged auditory session prints every seated group as bare numbers", () => {
  assert.equal(pdfGroupLabel({
    sessionType: "exercise_auditory",
    groupLabel: "Grupa 7, Grupa 8",
    structuredGroupName: "Grupa 7",
  }), "7,8");
});

test("a lab session prints its own group number", () => {
  assert.equal(pdfGroupLabel({
    sessionType: "exercise_computer",
    groupLabel: "",
    structuredGroupName: "Grupa 5",
  }), "5");
});

test("an exercise with neither a structured group nor a label prints nothing", () => {
  assert.equal(pdfGroupLabel({ sessionType: "exercise_auditory", groupLabel: "" }), "");
});

test("a free-text label is used when no structured group is linked", () => {
  assert.equal(pdfGroupLabel({ sessionType: "exercise_computer", groupLabel: "2" }), "2");
});
