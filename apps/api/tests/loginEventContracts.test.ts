import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { ILoginAnomalyService } from "../src/Domain/services/auth/login/ILoginAnomalyService";
import type { LoginEvent } from "../src/Domain/models/LoginEvent";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

const studentToken = signToken({
  sub: 7, role: "student", email: "mila@student.ac.rs",
  firstName: "Mila", lastName: "Jovic", plan: "free",
});

const adminToken = signToken({
  sub: 1, role: "super_admin", email: "superadmin@example.com",
  firstName: "Ana", lastName: "Admin", plan: "pro",
});

async function buildApp(service: Partial<ILoginAnomalyService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createLoginEventRouter } = await import("../src/presentation/routes/auth/loginEventRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/auth", createLoginEventRouter(service as ILoginAnomalyService));
  return app;
}

const sampleEvent: LoginEvent = {
  id: 3,
  userId: 7,
  role: "student",
  ipPrefix: "192.168.1.0",
  device: "Chrome na Windows",
  method: "password",
  isNewDevice: false,
  notifiedAt: null,
  createdAt: new Date("2026-07-29T10:00:00Z"),
};

test("authSignInHistory: returns the caller's sign-ins", async () => {
  const app = await buildApp({ getRecentForUser: async () => [sampleEvent] });
  const res = await app.request("/auth/sign-ins", {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.length, 1);
  assert.equal(body[0].device, "Chrome na Windows");
  assert.equal(body[0].method, "password");
});

test("authSignInHistory: scopes to the token, ignoring any caller-supplied identity", async () => {
  // There is no parameter naming an account, so the only identity that can reach the service is
  // the token's. This pins that.
  let seen: { userId: number; role: string } | null = null;
  const app = await buildApp({
    getRecentForUser: async (userId, role) => { seen = { userId, role }; return []; },
  });
  const res = await app.request("/auth/sign-ins?userId=999&role=super_admin", {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  assert.equal(res.status, 200);
  assert.deepEqual(seen, { userId: 7, role: "student" });
});

test("authSignInHistory: requires authentication", async () => {
  const app = await buildApp({ getRecentForUser: async () => [] });
  const res = await app.request("/auth/sign-ins");
  assert.equal(res.status, 401);
});

test("authSignInHistory: is available to every role", async () => {
  const app = await buildApp({ getRecentForUser: async () => [] });
  const res = await app.request("/auth/sign-ins", {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  assert.equal(res.status, 200);
});

test("authSignInHistory: never exposes the notified timestamp or internal ids", async () => {
  // `notifiedAt` and `userId` are operational detail; the owner has no use for them and they
  // describe our alerting behaviour rather than their account.
  const app = await buildApp({ getRecentForUser: async () => [sampleEvent] });
  const res = await app.request("/auth/sign-ins", {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const body = await res.json();
  assert.equal(body[0].notifiedAt, undefined);
  assert.equal(body[0].userId, undefined);
  assert.equal(body[0].role, undefined);
});

test("authSignInHistory: marks a flagged sign-in so the UI can highlight it", async () => {
  const app = await buildApp({
    getRecentForUser: async () => [{ ...sampleEvent, isNewDevice: true }],
  });
  const res = await app.request("/auth/sign-ins", {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const body = await res.json();
  assert.equal(body[0].isNewDevice, true);
});

test("authSignInHistory: serialises timestamps as ISO strings", async () => {
  const app = await buildApp({ getRecentForUser: async () => [sampleEvent] });
  const res = await app.request("/auth/sign-ins", {
    headers: { Authorization: `Bearer ${studentToken}` },
  });
  const body = await res.json();
  assert.equal(body[0].createdAt, "2026-07-29T10:00:00.000Z");
});
