import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateCourseHealth } from "../src/Application/services/courseHealth/courseHealthCalculator";
import type { CourseHealthSourceSnapshot } from "../src/Domain/dto/courseHealth/CourseHealthDto";

const now = new Date("2026-08-11T12:00:00.000Z");

function source(): CourseHealthSourceSnapshot {
  return {
    subject: { id: 3, name: "Programiranje", code: "PRG" },
    enrolledStudents: 20,
    publishedMaterials: 4,
    activities: [
      { activityId: 1, title: "Domaći", opensAt: new Date("2026-08-01T12:00:00Z"), dueAt: new Date("2026-08-10T12:00:00Z"), submissions: 8 },
      { activityId: 2, title: "Projekat", opensAt: new Date("2026-08-11T12:00:00Z"), dueAt: new Date("2026-08-12T12:00:00Z"), submissions: 0 },
      { activityId: 3, title: "Vežba", opensAt: new Date("2026-08-11T12:00:00Z"), dueAt: new Date("2026-08-12T18:00:00Z"), submissions: 0 },
    ],
    quizzes: [
      { quizId: 4, title: "Kviz", opensAt: new Date("2026-08-11T12:00:00Z"), closesAt: new Date("2026-08-12T20:00:00Z"), durationMinutes: 30, startedAttempts: 20, submittedAttempts: 14, abandonedAttempts: 5, answeredQuestions: 100, wrongAnswers: 65 },
    ],
  };
}

test("course health flags only due low-completion work and reports confidence", () => {
  const result = calculateCourseHealth(source(), now);
  assert.equal(result.activities[0]?.completionPercent, 40);
  assert.equal(result.activities[0]?.status, "warning");
  assert.equal(result.activities[0]?.confidence, "medium");
  assert.equal(result.activities[1]?.status, "not_due");
});

test("course health keeps material engagement explicitly untracked", () => {
  const result = calculateCourseHealth(source(), now);
  assert.deepEqual(result.coverage.materials, {
    status: "not_tracked",
    publishedCount: 4,
    reason: "material_views_not_recorded",
  });
});

test("course health flags high quiz abandonment and wrong-answer rates from sufficient samples", () => {
  const result = calculateCourseHealth(source(), now);
  assert.equal(result.quizzes[0]?.abandonmentPercent, 25);
  assert.equal(result.quizzes[0]?.abandonmentStatus, "warning");
  assert.equal(result.quizzes[0]?.wrongAnswerPercent, 65);
  assert.equal(result.quizzes[0]?.wrongAnswerStatus, "warning");
});

test("course health marks small cohorts as insufficient instead of making a verdict", () => {
  const input = source();
  input.enrolledStudents = 4;
  input.activities[0]!.submissions = 0;
  input.quizzes[0]!.startedAttempts = 4;
  input.quizzes[0]!.answeredQuestions = 12;
  const result = calculateCourseHealth(input, now);
  assert.equal(result.activities[0]?.status, "insufficient_data");
  assert.equal(result.quizzes[0]?.abandonmentStatus, "insufficient_data");
  assert.equal(result.quizzes[0]?.wrongAnswerStatus, "insufficient_data");
});

test("course health identifies tight and clustered upcoming deadlines deterministically", () => {
  const result = calculateCourseHealth(source(), now);
  assert.equal(result.deadlines.length, 3);
  assert.ok(result.deadlines.every((item) => item.clustered));
  assert.ok(result.deadlines.every((item) => item.tightWindow));
});
