import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IAuthService } from "../src/Domain/services/auth/IAuthService";

process.env.JWT_SECRET = "test-secret";

/**
 * Digest cadence preference routes (#71): `authGetStudentEmailPreferences`,
 * `authUpdateStudentEmailPreferences`, plus the cadence field added to the assistant pair.
 */

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

const studentToken = signToken({ sub: 5, role: "student" });
const assistantToken = signToken({ sub: 1, role: "assistant" });

async function buildApp(authService: Partial<IAuthService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createAuthRouter } = await import("../src/Presentation/routes/auth/authRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/auth", createAuthRouter(authService as IAuthService));
  return app;
}

// ── Student: read ───────────────────────────────────────────────────────────────────────────────

test("authGetStudentEmailPreferences: returns the student's cadence", async () => {
  const app = await buildApp({
    getStudentEmailPreferences: async () => ({ ok: true, value: { digestCadence: "weekly" } }),
  });

  const res = await app.request("/auth/student-email-preferences", {
    headers: { authorization: `Bearer ${studentToken}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { digestCadence: "weekly" });
});

test("authGetStudentEmailPreferences: 'off' is a valid cadence, not a missing value", async () => {
  const app = await buildApp({
    getStudentEmailPreferences: async () => ({ ok: true, value: { digestCadence: "off" } }),
  });

  const res = await app.request("/auth/student-email-preferences", {
    headers: { authorization: `Bearer ${studentToken}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { digestCadence: "off" });
});

test("authGetStudentEmailPreferences: a cadence outside the enum is rejected by respond(), not sent", async () => {
  // Guards the contract itself: the response schema is the last line of defence against a service
  // returning a value the client cannot interpret.
  const app = await buildApp({
    getStudentEmailPreferences: async () =>
      ({ ok: true, value: { digestCadence: "hourly" } }) as never,
  });

  const res = await app.request("/auth/student-email-preferences", {
    headers: { authorization: `Bearer ${studentToken}` },
  });

  assert.equal(res.status, 500);
});

test("authGetStudentEmailPreferences: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    getStudentEmailPreferences: async () => ({ ok: true, value: { digestCadence: "off" } }),
  });

  const res = await app.request("/auth/student-email-preferences");

  assert.equal(res.status, 401);
});

test("authGetStudentEmailPreferences: an assistant token cannot read a student's preference", async () => {
  const app = await buildApp({
    getStudentEmailPreferences: async () => ({ ok: true, value: { digestCadence: "off" } }),
  });

  const res = await app.request("/auth/student-email-preferences", {
    headers: { authorization: `Bearer ${assistantToken}` },
  });

  assert.equal(res.status, 403);
});

// ── Student: write ──────────────────────────────────────────────────────────────────────────────

test("authUpdateStudentEmailPreferences: each valid cadence is accepted and forwarded", async () => {
  for (const cadence of ["off", "daily", "weekly"] as const) {
    const seen: string[] = [];
    const app = await buildApp({
      updateStudentEmailPreferences: async (_id, dto) => {
        if (dto.digestCadence) seen.push(dto.digestCadence);
        return { ok: true, value: undefined };
      },
    });

    const res = await app.request("/auth/student-email-preferences", {
      method: "PATCH",
      headers: { authorization: `Bearer ${studentToken}`, "content-type": "application/json" },
      body: JSON.stringify({ digestCadence: cadence }),
    });

    assert.equal(res.status, 200, `cadence ${cadence} should be accepted`);
    assert.deepEqual(seen, [cadence]);
  }
});

test("authUpdateStudentEmailPreferences: the update is scoped to the caller's own id", async () => {
  const ids: number[] = [];
  const app = await buildApp({
    updateStudentEmailPreferences: async (id) => {
      ids.push(id);
      return { ok: true, value: undefined };
    },
  });

  await app.request("/auth/student-email-preferences", {
    method: "PATCH",
    headers: { authorization: `Bearer ${studentToken}`, "content-type": "application/json" },
    body: JSON.stringify({ digestCadence: "daily" }),
  });

  assert.deepEqual(ids, [5]);
});

test("authUpdateStudentEmailPreferences: an unknown cadence is rejected with 400", async () => {
  const app = await buildApp({
    updateStudentEmailPreferences: async () => ({ ok: true, value: undefined }),
  });

  const res = await app.request("/auth/student-email-preferences", {
    method: "PATCH",
    headers: { authorization: `Bearer ${studentToken}`, "content-type": "application/json" },
    body: JSON.stringify({ digestCadence: "hourly" }),
  });

  assert.equal(res.status, 400);
});

test("authUpdateStudentEmailPreferences: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({
    updateStudentEmailPreferences: async () => ({ ok: true, value: undefined }),
  });

  const res = await app.request("/auth/student-email-preferences", {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ digestCadence: "daily" }),
  });

  assert.equal(res.status, 401);
});

// ── Assistant: the cadence field added to the existing pair ──────────────────────────────────────

test("authGetAssistantEmailPreferences: the response now carries digestCadence alongside the legacy boolean", async () => {
  const app = await buildApp({
    getAssistantEmailPreferences: async () => ({
      ok: true,
      value: {
        sessionSummaryEmailEnabled: true,
        weeklyDigestEmailEnabled: true,
        digestCadence: "weekly",
      },
    }),
  });

  const res = await app.request("/auth/assistant-email-preferences", {
    headers: { authorization: `Bearer ${assistantToken}` },
  });

  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), {
    sessionSummaryEmailEnabled: true,
    weeklyDigestEmailEnabled: true,
    digestCadence: "weekly",
  });
});

test("authUpdateAssistantEmailPreferences: a cadence-only patch is accepted", async () => {
  const seen: unknown[] = [];
  const app = await buildApp({
    updateAssistantEmailPreferences: async (_id, dto) => {
      seen.push(dto);
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/auth/assistant-email-preferences", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken}`, "content-type": "application/json" },
    body: JSON.stringify({ digestCadence: "daily" }),
  });

  assert.equal(res.status, 200);
  assert.deepEqual(seen, [{ digestCadence: "daily" }]);
});

test("authUpdateAssistantEmailPreferences: the legacy boolean is still accepted, so an older client keeps working", async () => {
  const seen: unknown[] = [];
  const app = await buildApp({
    updateAssistantEmailPreferences: async (_id, dto) => {
      seen.push(dto);
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/auth/assistant-email-preferences", {
    method: "PATCH",
    headers: { authorization: `Bearer ${assistantToken}`, "content-type": "application/json" },
    body: JSON.stringify({ weeklyDigestEmailEnabled: true }),
  });

  assert.equal(res.status, 200);
  assert.deepEqual(seen, [{ weeklyDigestEmailEnabled: true }]);
});
