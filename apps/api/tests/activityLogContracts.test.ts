import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IActivityLogService } from "../src/Domain/services/activityLog/IActivityLogService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(activityLogService: Partial<IActivityLogService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createActivityLogRouter } = await import("../src/Presentation/routes/activityLog/activityLogRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/activity-log", createActivityLogRouter(activityLogService as IActivityLogService));
  return app;
}

const samplePage = {
  data: [
    {
      id: 1,
      assistantId: 7,
      facultyId: null,
      subjectId: 3,
      entity: "post" as const,
      action: "created" as const,
      entityId: 10,
      entityTitle: "Announcement",
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  total: 1,
  page: 1,
  limit: 5,
  totalPages: 1,
};

const studentToken = () => signToken({ sub: 1, email: "student@example.com", role: "student" });
const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });
const facultyManagerToken = (facultyId: number | null = 2) =>
  signToken({ sub: 9, email: "fm@example.com", role: "faculty_manager", facultyId });

test("activityLogMy: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getByAssistant: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/activity-log/my");

  assert.equal(res.status, 401);
});

test("activityLogMy: a non-assistant role is rejected with 403", async () => {
  const app = await buildApp({ getByAssistant: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/activity-log/my", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("activityLogMy: an assistant gets a schema-valid page as 200", async () => {
  const app = await buildApp({ getByAssistant: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/activity-log/my", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { data: Array<{ id: number }> };
  assert.equal(body.data[0]?.id, 1);
});

test("activityLogMy: days/page/limit query params are coerced and defaulted", async () => {
  let received: { days?: number; page?: number; limit?: number } = {};
  const app = await buildApp({
    getByAssistant: async (_assistantId, days, query) => {
      received = { days, ...query };
      return { ok: true, value: samplePage };
    },
  });

  await app.request("/activity-log/my", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.deepEqual(received, { days: 7, page: 1, limit: 5 });

  await app.request("/activity-log/my?days=14&page=2&limit=20", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });
  assert.deepEqual(received, { days: 14, page: 2, limit: 20 });
});

test("activityLogMy: an out-of-range days value is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ getByAssistant: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/activity-log/my?days=31", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 400);
});

test("activityLogMy: an invalid response shape (non-numeric id) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getByAssistant: async () => ({
      ok: true,
      value: { ...samplePage, data: [{ ...samplePage.data[0], id: "x" as never }] },
    }),
  });

  const res = await app.request("/activity-log/my", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 500);
});

test("activityLogMy: a service error surfaces with its mapped status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ getByAssistant: async () => ErrCode(MessageCode.SUBJECT_ACCESS_DENIED) });

  const res = await app.request("/activity-log/my", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("activityLogFaculty: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getByFaculty: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/activity-log/faculty");

  assert.equal(res.status, 401);
});

test("activityLogFaculty: a non-faculty_manager role is rejected with 403", async () => {
  const app = await buildApp({ getByFaculty: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/activity-log/faculty", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("activityLogFaculty: a faculty_manager gets a schema-valid page as 200", async () => {
  const app = await buildApp({ getByFaculty: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/activity-log/faculty", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { data: Array<{ id: number }> };
  assert.equal(body.data[0]?.id, 1);
});

test("activityLogFaculty: a faculty_manager without a facultyId in the token gets the existing 400 NO_FACULTY_ASSIGNED error", async () => {
  const app = await buildApp({ getByFaculty: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/activity-log/faculty", {
    headers: { authorization: `Bearer ${facultyManagerToken(null)}` },
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "NO_FACULTY_ASSIGNED");
});

test("activityLogFaculty: days/page/limit query params are coerced and defaulted", async () => {
  let received: { days?: number; page?: number; limit?: number } = {};
  const app = await buildApp({
    getByFaculty: async (_facultyId, days, query) => {
      received = { days, ...query };
      return { ok: true, value: samplePage };
    },
  });

  await app.request("/activity-log/faculty?days=3&page=4&limit=50", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });
  assert.deepEqual(received, { days: 3, page: 4, limit: 50 });
});

test("activityLogFaculty: an invalid response shape (non-numeric id) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getByFaculty: async () => ({
      ok: true,
      value: { ...samplePage, data: [{ ...samplePage.data[0], id: "x" as never }] },
    }),
  });

  const res = await app.request("/activity-log/faculty", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 500);
});

test("activityLogFaculty: a service error surfaces with its mapped status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ getByFaculty: async () => ErrCode(MessageCode.SUBJECT_ACCESS_DENIED) });

  const res = await app.request("/activity-log/faculty", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 403);
});
