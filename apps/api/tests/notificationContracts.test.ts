import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { INotificationBaseService } from "../src/Domain/services/notification/INotificationBaseService";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

function fakePlanDefinitionService(features: string[]): IPlanDefinitionService {
  return {
    listPlans: async () => ({ ok: true, value: [] }),
    getPlan: async () => ({ ok: true, value: null }),
    getPlanByName: async () => ({ ok: true, value: { id: 1, name: "pro", features } as never }),
    createPlan: async () => ({ ok: true, value: {} as never }),
    updatePlan: async () => ({ ok: true, value: {} as never }),
  };
}

async function buildApp(notificationService: Partial<INotificationBaseService>, planFeatures: string[] = ["notifications"]) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createNotificationRouter } = await import("../src/Presentation/routes/notification/notificationRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route("/notifications", createNotificationRouter(notificationService as INotificationBaseService));
  return app;
}

const sampleNotification = {
  id: 1,
  subject: {
    id: 5,
    name: "Math 101",
    code: "MATH101",
    academicYear: "2025/2026",
    sortOrder: 1,
    absenceThreshold: 3,
    sessionTypeLimits: { lecture: 10 },
    isActive: true,
    allowSelfEnrollment: false,
    smer: "CS",
    createdAt: "2026-01-01T00:00:00.000Z",
    assistant_id: 7,
  },
  assistantId: 7,
  type: "INFO" as const,
  category: "GENERAL" as const,
  message: "Welcome to the course",
  isRead: false,
  targetStudentId: null,
  target: null,
  createdAt: "2026-01-01T00:00:00.000Z",
};

const studentToken = () => signToken({ sub: 1, email: "student@example.com", role: "student" });
const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });

test("notificationList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    getAllPaged: async () => ({ ok: true, value: { data: [sampleNotification], total: 1, page: 1, limit: 10, totalPages: 1 } }),
  });

  const res = await app.request("/notifications");

  assert.equal(res.status, 401);
});

test("notificationList: a non-student role is rejected with 403", async () => {
  const app = await buildApp({
    getAllPaged: async () => ({ ok: true, value: { data: [sampleNotification], total: 1, page: 1, limit: 10, totalPages: 1 } }),
  });

  const res = await app.request("/notifications", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("notificationList: an invalid pagination query is rejected with 400", async () => {
  const app = await buildApp({
    getAllPaged: async () => ({ ok: true, value: { data: [sampleNotification], total: 1, page: 1, limit: 10, totalPages: 1 } }),
  });

  const res = await app.request("/notifications?page=0", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 400);
});

test("notificationList: a student gets a schema-valid page as 200", async () => {
  const app = await buildApp({
    getAllPaged: async () => ({ ok: true, value: { data: [sampleNotification], total: 1, page: 1, limit: 10, totalPages: 1 } }),
  });

  const res = await app.request("/notifications?page=1&limit=10", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { data: Array<{ id: number }> };
  assert.equal(body.data[0]?.id, 1);
});

test("notificationList: an invalid response shape (bad `type` enum) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getAllPaged: async () => ({
      ok: true,
      value: {
        data: [{ ...sampleNotification, type: "ALERT" as never }],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      },
    }),
  });

  const res = await app.request("/notifications", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 500);
});

test("notificationSend: structured targets accept only the allow-listed entity shape", async () => {
  let received: unknown;
  const app = await buildApp({ send: async (_assistantId, dto) => {
    received = dto;
    return { ok: true, value: { sent: 1 } };
  } });

  const res = await app.request("/notifications/send", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({
      subjectId: 5,
      message: "Your grade is ready",
      category: "GRADES",
      target: { type: "grade", id: 9 },
    }),
  });

  assert.equal(res.status, 200);
  assert.deepEqual((received as { target?: unknown }).target, { type: "grade", id: 9 });
});

test("notificationSend: arbitrary target URLs are rejected at the contract boundary", async () => {
  const app = await buildApp({ send: async () => ({ ok: true, value: { sent: 1 } }) });

  const res = await app.request("/notifications/send", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, message: "Open this", target: { url: "https://example.test" } }),
  });

  assert.equal(res.status, 400);
});

test("notificationGetPreferences: preferences are available only to the current student or assistant", async () => {
  const preferences = [{ category: "GRADES" as const, channel: "IN_APP" as const, enabled: false }];
  const app = await buildApp({
    getPreferences: async () => ({ ok: true, value: preferences }),
    updatePreferences: async () => ({ ok: true, value: preferences }),
  });

  const get = await app.request("/notifications/preferences", { headers: { authorization: `Bearer ${studentToken()}` } });
  assert.equal(get.status, 200);
  assert.deepEqual((await get.json() as { preferences: unknown[] }).preferences, preferences);

  const put = await app.request("/notifications/preferences", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ preferences }),
  });
  assert.equal(put.status, 200);
});

test("notificationUpdatePreferences: rejects an arbitrary category before reaching the service", async () => {
  const app = await buildApp({ updatePreferences: async () => ({ ok: true, value: [] }) });
  const res = await app.request("/notifications/preferences", {
    method: "PUT",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ preferences: [{ category: "OTHER", channel: "IN_APP", enabled: false }] }),
  });
  assert.equal(res.status, 400);
});

test("notificationUnreadCount: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getUnreadCount: async () => ({ ok: true, value: 3 }) });

  const res = await app.request("/notifications/unread-count");

  assert.equal(res.status, 401);
});

test("notificationUnreadCount: a student gets a schema-valid count as 200", async () => {
  const app = await buildApp({ getUnreadCount: async () => ({ ok: true, value: 3 }) });

  const res = await app.request("/notifications/unread-count", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { count: number };
  assert.equal(body.count, 3);
});

test("notificationUnreadCount: an invalid response shape (non-numeric count) is rejected, not sent as 200", async () => {
  const app = await buildApp({ getUnreadCount: async () => ({ ok: true, value: "three" as never }) });

  const res = await app.request("/notifications/unread-count", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 500);
});

test("notificationMarkAllRead: a non-student role is rejected with 403", async () => {
  const app = await buildApp({ markAllRead: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/notifications/read-all", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("notificationMarkAllRead: a student gets a schema-valid message as 200", async () => {
  const app = await buildApp({ markAllRead: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/notifications/read-all", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.ok(body.message.length > 0);
});

test("notificationMarkOneRead: an invalid id param is rejected with 400", async () => {
  const app = await buildApp({ markOneRead: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/notifications/not-a-number/read", {
    method: "PATCH",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 400);
});

test("notificationMarkOneRead: a student gets a schema-valid message as 200", async () => {
  const app = await buildApp({ markOneRead: async () => ({ ok: true, value: undefined }) });

  const res = await app.request("/notifications/1/read", {
    method: "PATCH",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string };
  assert.ok(body.message.length > 0);
});

test("notificationMarkOneRead: a service error surfaces as the error's own status code", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({
    markOneRead: async () => ErrCode(MessageCode.SUBJECT_ACCESS_DENIED),
  });

  const res = await app.request("/notifications/1/read", {
    method: "PATCH",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("notificationSend: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ send: async () => ({ ok: true, value: { sent: 1 } }) });

  const res = await app.request("/notifications/send", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, message: "hello" }),
  });

  assert.equal(res.status, 401);
});

test("notificationSend: a student role is rejected with 403", async () => {
  const app = await buildApp({ send: async () => ({ ok: true, value: { sent: 1 } }) });

  const res = await app.request("/notifications/send", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, message: "hello" }),
  });

  assert.equal(res.status, 403);
});

test("notificationSend: an assistant without the `notifications` feature is rejected with 403", async () => {
  const app = await buildApp({ send: async () => ({ ok: true, value: { sent: 1 } }) }, []);

  const res = await app.request("/notifications/send", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, message: "hello" }),
  });

  assert.equal(res.status, 403);
  // The gate must emit the structured, locale-agnostic envelope (clients localize on `code`),
  // not hardcoded prose. `params` carries the plan/feature for the upsell message.
  const body = await res.json() as { code?: string; params?: Record<string, string>; message?: string };
  assert.equal(body.code, "FEATURE_NOT_IN_PLAN");
  assert.equal(body.params?.feature, "notifications");
  // `params` also echoes the caller's effective `plan` for the upsell copy, but this fixture's
  // token carries no `plan` claim and `JSON.stringify` drops undefined-valued keys, so it is
  // absent here. The gate must not leak untranslated prose as the user-facing message either.
  assert.equal(body.message, "Feature is not available on the caller's current plan");
});

test("notificationSend: an invalid body (empty message) is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ send: async () => ({ ok: true, value: { sent: 1 } }) });

  const res = await app.request("/notifications/send", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, message: "" }),
  });

  assert.equal(res.status, 400);
});

test("notificationSend: an assistant with the `notifications` feature gets a schema-valid result as 200", async () => {
  const app = await buildApp({ send: async () => ({ ok: true, value: { sent: 4 } }) });

  const res = await app.request("/notifications/send", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, message: "hello" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { sent: number };
  assert.equal(body.sent, 4);
});

test("notificationSend: an invalid response shape (non-numeric `sent`) is rejected, not sent as 200", async () => {
  const app = await buildApp({ send: async () => ({ ok: true, value: { sent: "four" as never } }) });

  const res = await app.request("/notifications/send", {
    method: "POST",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ subjectId: 5, message: "hello" }),
  });

  assert.equal(res.status, 500);
});

// ── notificationGetSnooze / notificationSetSnooze (#86) ──────────────────────

test("notificationGetSnooze: `/notifications/snooze` is not shadowed by `/:id/read`", async () => {
  // mountContractRouter registers in manifest order, so the literal /snooze route must precede
  // the /:id param routes. A regression would route this to markOneRead with id="snooze".
  let markOneReadCalled = false;
  const app = await buildApp({
    getSnooze: async () => ({ ok: true, value: { snoozedUntil: null } }),
    markOneRead: async () => { markOneReadCalled = true; return { ok: true, value: undefined }; },
  });

  const res = await app.request("/notifications/snooze", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  assert.equal(markOneReadCalled, false);
  assert.deepEqual(await res.json(), { snoozedUntil: null });
});

test("notificationSetSnooze: a valid instant is forwarded and echoed back", async () => {
  const until = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  let received: Date | null | undefined;
  const app = await buildApp({
    setSnooze: async (_studentId, value) => {
      received = value;
      return { ok: true, value: { snoozedUntil: value } };
    },
  });

  const res = await app.request("/notifications/snooze", {
    method: "PUT",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ snoozedUntil: until }),
  });

  assert.equal(res.status, 200);
  assert.equal(received?.toISOString(), until);
});

test("notificationSetSnooze: a snooze beyond 30 days is clamped, not rejected", async () => {
  // Intent ("mute me for a long while") is honored; the cap stops a forgotten snooze from
  // muting notifications for a whole academic year.
  const farFuture = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString();
  let received: Date | null | undefined;
  const app = await buildApp({
    setSnooze: async (_studentId, value) => {
      received = value;
      return { ok: true, value: { snoozedUntil: value } };
    },
  });

  const res = await app.request("/notifications/snooze", {
    method: "PUT",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ snoozedUntil: farFuture }),
  });

  assert.equal(res.status, 200);
  assert.ok(received != null);
  const maxAllowed = Date.now() + 31 * 24 * 60 * 60 * 1000;
  assert.ok(received.getTime() < maxAllowed, "expected the snooze to be clamped to ~30 days");
});

test("notificationSetSnooze: null clears the snooze", async () => {
  let received: Date | null | undefined = undefined;
  const app = await buildApp({
    setSnooze: async (_studentId, value) => {
      received = value;
      return { ok: true, value: { snoozedUntil: null } };
    },
  });

  const res = await app.request("/notifications/snooze", {
    method: "PUT",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ snoozedUntil: null }),
  });

  assert.equal(res.status, 200);
  assert.equal(received, null);
  assert.deepEqual(await res.json(), { snoozedUntil: null });
});

test("notificationSetSnooze: a non-datetime value is rejected with 400", async () => {
  const app = await buildApp({
    setSnooze: async () => ({ ok: true, value: { snoozedUntil: null } }),
  });

  const res = await app.request("/notifications/snooze", {
    method: "PUT",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ snoozedUntil: "tomorrow" }),
  });

  assert.equal(res.status, 400);
});

test("notificationSetSnooze: an assistant is rejected with 403 (student-only)", async () => {
  const app = await buildApp({
    setSnooze: async () => ({ ok: true, value: { snoozedUntil: null } }),
  });

  const res = await app.request("/notifications/snooze", {
    method: "PUT",
    headers: { authorization: `Bearer ${assistantToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ snoozedUntil: null }),
  });

  assert.equal(res.status, 403);
});
