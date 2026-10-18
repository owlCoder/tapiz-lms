import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IAuthService } from "../src/Domain/services/auth/IAuthService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(authService: Partial<IAuthService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createAuthRouter } = await import("../src/presentation/routes/auth/authRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/auth", createAuthRouter(authService as IAuthService));
  return app;
}

test("authVerify2fa: requires and forwards the password challenge credential", async () => {
  let received: unknown[] = [];
  const app = await buildApp({
    verify2FA: async (...args) => {
      received = args;
      return { ok: true, value: { token: "jwt", role: "student" } };
    },
  });
  const request = (body: unknown) => app.request("/auth/verify-2fa", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
  });
  assert.equal((await request({ email: "ana@example.com", code: "123456" })).status, 400);
  assert.deepEqual(received, []);
  const challengeToken = "a".repeat(64);
  assert.equal((await request({ email: "ana@example.com", code: "123456", challengeToken })).status, 200);
  assert.deepEqual(received.slice(0, 3), ["ana@example.com", "123456", challengeToken]);
});

test("authLogin: success response satisfies loginResultSchema (token+role present)", async () => {
  const app = await buildApp({
    login: async () => ({
      ok: true,
      value: { token: "jwt-token", role: "student", firstName: "Ana", lastName: "Test" },
    }),
  });

  const res = await app.request("/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "ana@example.com", password: "secret123" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { token: string; role: string };
  assert.equal(body.token, "jwt-token");
  assert.equal(body.role, "student");
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.equal(res.headers.get("pragma"), "no-cache");
});

test("authLogin: a raw Date createdAt (as login strategies return) is serialized before validation, not rejected as a 500 — regression for student login bug", async () => {
  const app = await buildApp({
    login: async () => ({
      ok: true,
      value: { token: "jwt-token", role: "student", firstName: "Ana", lastName: "Test", email: "ana@example.com", createdAt: new Date("2024-01-01T00:00:00.000Z") },
    }),
  });

  const res = await app.request("/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "ana@example.com", password: "secret123" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { createdAt: string };
  assert.equal(body.createdAt, "2024-01-01T00:00:00.000Z");
});

test("authLogin: 2FA-challenge response satisfies the discriminated union (no token/role required)", async () => {
  const app = await buildApp({
    login: async () => ({
      ok: true,
      value: { twoFactorRequired: true, twoFactorMethod: "email", challengeToken: "a".repeat(64), email: "ana@example.com" },
    }),
  });

  const res = await app.request("/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "ana@example.com", password: "secret123" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { twoFactorRequired: boolean };
  assert.equal(body.twoFactorRequired, true);
});

test("authLogin: a service returning an empty bag ({}) is rejected, not sent as 200 — proves the bag-of-optionals bug is closed", async () => {
  const app = await buildApp({
    // Simulates a `LoginResult` that satisfies none of the three valid branches.
    login: async () => ({ ok: true, value: {} }),
  });

  const res = await app.request("/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "ana@example.com", password: "secret123" }),
  });

  // `respond()` throws on schema mismatch in dev/test; the global error handler turns that into a 500,
  // never a 200 with an empty/invalid body.
  assert.equal(res.status, 500);
});

test("authLogin: invalid request body is rejected before reaching the service (400)", async () => {
  let called = false;
  const app = await buildApp({
    login: async () => {
      called = true;
      return { ok: true, value: { token: "x", role: "student" } };
    },
  });

  const res = await app.request("/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "not-an-email" }),
  });

  assert.equal(res.status, 400);
  assert.equal(called, false);
  const body = (await res.json()) as { message: string; code?: string };
  assert.equal(typeof body.message, "string");
});

test("authRegister: normalizes the enrollment year sent by browser selects before calling the service", async () => {
  let receivedEnrollmentYear: number | undefined;
  const app = await buildApp({
    registerStudent: async (dto) => {
      receivedEnrollmentYear = dto.enrollmentYear;
      return { ok: true, value: undefined };
    },
  });

  const res = await app.request("/auth/register", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      studyProgramId: 1,
      indexNumber: 51,
      enrollmentYear: " 2026 ",
      lastName: "Jovanović",
      firstName: "Danijel",
      email: "danijel.pr51.2026@uns.ac.rs",
      password: "password123",
    }),
  });

  assert.equal(res.status, 201);
  assert.equal(receivedEnrollmentYear, 2026);
});

test("authTwoFAStatus: requires bearer auth (401 without token)", async () => {
  const app = await buildApp({});

  const res = await app.request("/auth/2fa-status");

  assert.equal(res.status, 401);
});

test("authTwoFAStatus: role-restricted to student/assistant — a super_admin token is rejected (403)", async () => {
  const app = await buildApp({
    get2FAStatus: async () => ({ ok: true, value: { enabled: false, method: "email" } }),
  });

  const token = signToken({ sub: 1, email: "admin@example.com", role: "super_admin" });
  const res = await app.request("/auth/2fa-status", {
    headers: { authorization: `Bearer ${token}` },
  });

  assert.equal(res.status, 403);
});

test("authTwoFAStatus: student token is authorized and gets a schema-valid response", async () => {
  const app = await buildApp({
    get2FAStatus: async (userId, role) => {
      assert.equal(userId, 7);
      assert.equal(role, "student");
      return { ok: true, value: { enabled: true, method: "totp" } };
    },
  });

  const token = signToken({ sub: 7, email: "student@example.com", role: "student" });
  const res = await app.request("/auth/2fa-status", {
    headers: { authorization: `Bearer ${token}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { enabled: boolean; method: string };
  assert.deepEqual(body, { enabled: true, method: "totp" });
});

test("authTwoFAStatus: an invalid response shape (wrong `method` enum) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    // `method` must be "email" | "totp" per twoFAStatusSchema — simulates a service returning
    // a shape that no longer matches the contract.
    get2FAStatus: async () => ({ ok: true, value: { enabled: true, method: "sms" } as never }),
  });

  const token = signToken({ sub: 7, email: "student@example.com", role: "student" });
  const res = await app.request("/auth/2fa-status", {
    headers: { authorization: `Bearer ${token}` },
  });

  assert.equal(res.status, 500);
});

test("authLogin: a structured service error produces an envelope with `code` (domain error path)", async () => {
  const app = await buildApp({
    login: async () => ({
      ok: false,
      error: { code: "INVALID_CREDENTIALS", message: "Pogrešan email ili lozinka" },
      statusCode: 401,
    }),
  });

  const res = await app.request("/auth/login", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "ana@example.com", password: "wrong" }),
  });

  assert.equal(res.status, 401);
  const body = (await res.json()) as { code?: string; message: string };
  assert.equal(body.code, "INVALID_CREDENTIALS");
  assert.equal(typeof body.message, "string");
});

test("authListActiveSessions: student sees only contract-safe active session families", async () => {
  const app = await buildApp({
    listActiveSessions: async (userId, role, currentFamilyId) => {
      assert.equal(userId, 7); assert.equal(role, "student"); assert.equal(currentFamilyId, "11111111-1111-4111-8111-111111111111");
      return { ok: true, value: [{ id: currentFamilyId!, clientName: "Web browser", createdAt: new Date("2026-01-01T00:00:00Z"), lastSeenAt: new Date("2026-01-02T00:00:00Z"), expiresAt: new Date("2026-01-08T00:00:00Z"), isCurrent: true }] };
    },
  });
  const token = signToken({ sub: 7, role: "student", sessionFamilyId: "11111111-1111-4111-8111-111111111111" });
  const res = await app.request("/auth/sessions", { headers: { authorization: `Bearer ${token}` } });
  assert.equal(res.status, 200);
  const body = await res.json() as Array<Record<string, unknown>>;
  assert.equal(body[0]?.id, "11111111-1111-4111-8111-111111111111");
  assert.equal("jti" in (body[0] ?? {}), false); assert.equal("token" in (body[0] ?? {}), false);
});

test("authRevokeActiveSession: invokes self-scoped family revocation", async () => {
  const app = await buildApp({
    revokeSession: async (userId, role, familyId) => {
      assert.equal(userId, 7); assert.equal(role, "student"); assert.equal(familyId, "22222222-2222-4222-8222-222222222222");
      return { ok: true, value: undefined };
    },
  });
  const token = signToken({ sub: 7, role: "student" });
  const res = await app.request("/auth/sessions/22222222-2222-4222-8222-222222222222", { method: "DELETE", headers: { authorization: `Bearer ${token}` } });
  assert.equal(res.status, 200);
});

test("authRevokeOtherActiveSessions: preserves caller family by passing its opaque id", async () => {
  const app = await buildApp({
    revokeOtherSessions: async (userId, role, familyId) => {
      assert.equal(userId, 7); assert.equal(role, "student"); assert.equal(familyId, "33333333-3333-4333-8333-333333333333");
      return { ok: true, value: undefined };
    },
  });
  const token = signToken({ sub: 7, role: "student", sessionFamilyId: "33333333-3333-4333-8333-333333333333" });
  const res = await app.request("/auth/sessions/revoke-others", { method: "POST", headers: { authorization: `Bearer ${token}` } });
  assert.equal(res.status, 200);
});
