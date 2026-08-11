import test from "node:test";
import assert from "node:assert/strict";
import { CoursePreviewService } from "../src/Application/services/coursePreview/CoursePreviewService";
import { activityState, publicationState, quizWindowState } from "../src/Application/services/coursePreview/coursePreviewRules";
import { MessageCode } from "../src/shared/errorCode";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { ICoursePreviewService } from "../src/Domain/services/coursePreview/ICoursePreviewService";

process.env.JWT_SECRET = "test-secret";

const OPEN = new Date("2026-09-01T08:00:00.000Z");
const CLOSE = new Date("2026-09-01T10:00:00.000Z");

test("course preview uses the same inclusive quiz boundaries as student availability", () => {
  assert.deepEqual(quizWindowState(OPEN, CLOSE, new Date(OPEN)), { status: "visible", reason: "window_active" });
  assert.deepEqual(quizWindowState(OPEN, CLOSE, new Date(CLOSE)), { status: "visible", reason: "window_active" });
  assert.deepEqual(quizWindowState(OPEN, CLOSE, new Date(CLOSE.getTime() + 1)), { status: "expired", reason: "window_closed" });
});

test("course preview uses the student material expiry boundary", () => {
  assert.deepEqual(publicationState(true, OPEN, CLOSE, new Date(OPEN)), { status: "visible", reason: "published" });
  assert.deepEqual(publicationState(true, OPEN, CLOSE, new Date(CLOSE)), { status: "expired", reason: "window_closed" });
});

test("course preview keeps upload open through its closing instant", () => {
  assert.deepEqual(activityState(OPEN, OPEN, CLOSE, new Date(CLOSE)), { status: "visible", reason: "window_active" });
  assert.deepEqual(activityState(OPEN, OPEN, CLOSE, new Date(CLOSE.getTime() + 1)), { status: "locked", reason: "upload_closed" });
});

test("course preview refuses an assistant who is not assigned to the subject before loading students", async () => {
  let repositoryCalled = false;
  const service = new CoursePreviewService(
    {
      listStudents: async () => { repositoryCalled = true; return []; },
      loadContent: async () => { repositoryCalled = true; throw new Error("must not run"); },
    },
    { hasAccess: async () => ({ ok: true, value: false }) } as never,
  );

  const result = await service.listViewers(44, 9);
  assert.equal(result.ok, false);
  assert.equal(!result.ok && result.error.code, MessageCode.SUBJECT_ACCESS_DENIED);
  assert.equal(repositoryCalled, false);
});

test("group preview automatically scopes the group to the course direction", async () => {
  const service = new CoursePreviewService(
    {
      listStudents: async () => [
        { id: 1, label: "PR Student", group: 3, direction: "PR", directionLabel: "Primenjeno računarstvo", teamId: null },
        { id: 2, label: "SI Student", group: 3, direction: "SI", directionLabel: "Softversko inženjerstvo", teamId: null },
      ],
      loadContent: async () => ({
        subject: { id: 9, name: "Algoritmi", code: "ALG", academicYear: "2025/2026" },
        materials: [],
        quizzes: [],
        quizTeamWindows: [],
        activities: [],
        syllabus: [],
      }),
    },
    { hasAccess: async () => ({ ok: true, value: true }) } as never,
  );

  const result = await service.preview(44, 9, {
    asOf: "2026-09-01T09:00:00.000Z",
    target: "group",
    group: 3,
    direction: "PR",
  });

  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.target.studentCount, 1);
  assert.equal(result.value.target.label, "3 · Primenjeno računarstvo");
});

async function buildApp(service: Partial<ICoursePreviewService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createCoursePreviewRouter } = await import("../src/Presentation/routes/coursePreview/coursePreviewRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/course-preview", createCoursePreviewRouter(service as ICoursePreviewService));
  return app;
}

const assistantToken = () => jwt.sign({ sub: 44, role: "assistant", email: "teacher@example.com" }, process.env.JWT_SECRET as string);

test("coursePreviewViewers: returns only minimal student selector data", async () => {
  const app = await buildApp({
    listViewers: async () => ({
      ok: true,
      value: { students: [{ id: 9, label: "Student One (PR 1/2025)", group: 1, direction: "PR" }], groups: [1], directions: [{ value: "PR", label: "Primenjeno računarstvo" }] },
    }),
  });
  const response = await app.request("/course-preview/subjects/3/viewers", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.equal(response.status, 200);
  const body = await response.json() as { students: Array<Record<string, unknown>>; directions: Array<{ value: string; label: string }> };
  assert.equal(body.students[0]?.email, undefined);
  assert.equal(body.students[0]?.id, 9);
  assert.deepEqual(body.directions, [{ value: "PR", label: "Primenjeno računarstvo" }]);
});

test("coursePreviewRun: rejects a student role before the read-only preview service", async () => {
  let called = false;
  const app = await buildApp({
    preview: async () => { called = true; throw new Error("must not run"); },
  });
  const studentToken = jwt.sign({ sub: 9, role: "student", email: "student@example.com" }, process.env.JWT_SECRET as string);
  const response = await app.request(
    "/course-preview/subjects/3?asOf=2026-09-01T09%3A00%3A00.000Z&target=student&studentId=9",
    { headers: { authorization: `Bearer ${studentToken}` } },
  );
  assert.equal(response.status, 403);
  assert.equal(called, false);
});
