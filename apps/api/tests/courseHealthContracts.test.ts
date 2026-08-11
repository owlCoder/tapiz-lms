import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { ICourseHealthService } from "../src/Domain/services/courseHealth/ICourseHealthService";

process.env.JWT_SECRET = "test-secret";

const sample = {
  subject: { id: 3, name: "Programiranje", code: "PRG" },
  generatedAt: "2026-08-11T12:00:00.000Z",
  enrolledStudents: 20,
  summary: { warningCount: 0, insufficientDataCount: 0, dueActivities: 0, closedQuizzes: 0, upcomingDeadlines: 0 },
  coverage: { materials: { status: "not_tracked" as const, publishedCount: 2, reason: "material_views_not_recorded" as const }, activities: "submission_completion" as const, quizzes: "attempts_and_submitted_answers" as const },
  thresholds: { minimumEntitySample: 10, minimumAnswerSample: 20, lowCompletionPercent: 60, highAbandonmentPercent: 20, highWrongAnswerPercent: 60, tightWindowHours: 48, deadlineClusterHours: 48, deadlineClusterMinimumItems: 3, upcomingWindowDays: 7 },
  activities: [], quizzes: [], deadlines: [],
};

function token(role: "student" | "assistant") {
  return jwt.sign({ sub: 7, role, plan: "starter", email: `${role}@example.com`, facultyId: 2, universityId: 1 }, process.env.JWT_SECRET as string);
}

async function buildApp(service: Partial<ICourseHealthService>, planFeatures: string[] = ["analytics"]) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createCourseHealthRouter } = await import("../src/Presentation/routes/courseHealth/courseHealthRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", (c, next) => {
    c.set("planDefinitionService", {
      getPlanByName: async () => ({ ok: true, value: { features: planFeatures } }),
    } as never);
    return next();
  });
  app.route("/course-health", createCourseHealthRouter(service as ICourseHealthService));
  return app;
}

test("courseHealthSubject: rejects anonymous and student callers", async () => {
  const app = await buildApp({ getSubjectHealth: async () => ({ ok: true, value: sample }) });
  assert.equal((await app.request("/course-health/subjects/3")).status, 401);
  assert.equal((await app.request("/course-health/subjects/3", { headers: { authorization: `Bearer ${token("student")}` } })).status, 403);
});

test("courseHealthSubject: passes assistant and tenant scope to the service and validates the response", async () => {
  let received: unknown;
  const app = await buildApp({
    getSubjectHealth: async (subjectId, assistantId, tenant) => {
      received = { subjectId, assistantId, tenant };
      return { ok: true, value: sample };
    },
  });
  const response = await app.request("/course-health/subjects/3", { headers: { authorization: `Bearer ${token("assistant")}` } });
  assert.equal(response.status, 200);
  assert.deepEqual(received, { subjectId: 3, assistantId: 7, tenant: { facultyId: 2, universityId: 1 } });
  assert.deepEqual(await response.json(), sample);
});

test("courseHealthSubject: rejects malformed subject ids before the service", async () => {
  let called = false;
  const app = await buildApp({ getSubjectHealth: async () => { called = true; return { ok: true, value: sample }; } });
  const response = await app.request("/course-health/subjects/nope", { headers: { authorization: `Bearer ${token("assistant")}` } });
  assert.equal(response.status, 400);
  assert.equal(called, false);
});

test("courseHealthSubject: enforces the analytics plan feature", async () => {
  let called = false;
  const app = await buildApp({
    getSubjectHealth: async () => {
      called = true;
      return { ok: true, value: sample };
    },
  }, []);
  const response = await app.request("/course-health/subjects/3", {
    headers: { authorization: `Bearer ${token("assistant")}` },
  });
  assert.equal(response.status, 403);
  assert.equal(called, false);
});
