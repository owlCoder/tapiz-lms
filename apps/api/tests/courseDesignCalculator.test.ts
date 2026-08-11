import { test } from "node:test";
import assert from "node:assert/strict";
import { buildCourseDesignWorkspace } from "../src/Application/services/courseDesign/courseDesignCalculator";
import type { CoursePreviewContent } from "../src/Domain/repositories/coursePreview/ICoursePreviewRepository";
import type { CourseDesignStoredState } from "../src/Domain/repositories/courseDesign/ICourseDesignRepository";

const emptyPlan = { prerequisites: [], estimates: [], scheduleChanges: [] } as const;

function content(): CoursePreviewContent {
  return {
    subject: { id: 7, name: "Algoritmi", code: "ALG", academicYear: "2026/2027" },
    materials: [
      { id: 1, title: "Uvod", isPublished: true, publishAt: new Date("2026-10-01T08:00:00Z"), expiresAt: null },
      { id: 2, title: "Grafovi", isPublished: true, publishAt: new Date("2026-10-02T08:00:00Z"), expiresAt: null },
      { id: 3, title: "Dodatak", isPublished: true, publishAt: null, expiresAt: null },
    ],
    quizzes: [{ id: 4, title: "Kviz", opensAt: new Date("2026-10-05T08:00:00Z"), closesAt: new Date("2026-10-05T09:00:00Z"), durationMinutes: 30 }],
    quizTeamWindows: [],
    activities: [{ id: 5, title: "Zadatak", visibleFrom: new Date("2026-10-01T08:00:00Z"), uploadsOpenAt: null, uploadsCloseAt: new Date("2026-10-05T10:00:00Z") }],
    syllabus: [{ id: 6, title: "Prva nedelja", weekNumber: 1, materialIds: [1, 2] }],
  };
}

function state(overrides: Partial<CourseDesignStoredState> = {}): CourseDesignStoredState {
  return { publishedPlan: { ...emptyPlan }, draftPlan: null, draftBaseVersion: null, version: 1, draftUpdatedAt: null, ...overrides };
}

test("course design maps syllabus links and reports orphaned material", () => {
  const workspace = buildCourseDesignWorkspace(content(), state())!;
  assert.equal(workspace.edges.filter((edge) => edge.type === "contains").length, 2);
  assert.deepEqual(workspace.diagnostics.find((item) => item.code === "orphan_material")?.nodeKeys, ["material:3"]);
});

test("course design draft exposes schedule and workload diff without changing current values", () => {
  const workspace = buildCourseDesignWorkspace(content(), state({
    draftPlan: {
      prerequisites: [],
      estimates: [{ nodeKey: "activity:5", minutes: 600 }],
      scheduleChanges: [{ nodeKey: "activity:5", availableUntil: "2026-10-07T10:00:00.000Z" }],
    },
    draftBaseVersion: 1,
    draftUpdatedAt: new Date("2026-08-11T12:00:00Z"),
  }))!;
  const activity = workspace.nodes.find((node) => node.key === "activity:5")!;
  assert.equal(activity.current.availableUntil, "2026-10-05T10:00:00.000Z");
  assert.equal(activity.planned.availableUntil, "2026-10-07T10:00:00.000Z");
  assert.equal(activity.currentEstimatedMinutes, 120);
  assert.equal(activity.plannedEstimatedMinutes, 600);
  assert.deepEqual(workspace.changes[0]?.fields.sort(), ["availableUntil", "estimatedMinutes"]);
});

test("course design detects prerequisite cycles and clustered deadlines", () => {
  const workspace = buildCourseDesignWorkspace(content(), state({
    draftPlan: {
      prerequisites: [
        { from: "quiz:4", to: "activity:5", minimumScorePercent: 60 },
        { from: "activity:5", to: "quiz:4", minimumScorePercent: null },
      ],
      estimates: [], scheduleChanges: [],
    },
    draftBaseVersion: 1, draftUpdatedAt: new Date(),
  }))!;
  assert.ok(workspace.diagnostics.some((item) => item.code === "cycle" && item.severity === "critical"));
});
