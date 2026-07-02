import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IAuditService } from "../src/Domain/services/audit/IAuditService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(auditService: Partial<IAuditService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createAuditRouter } = await import("../src/Presentation/routes/audit/auditRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/audit", createAuditRouter(auditService as IAuditService));
  return app;
}

const samplePage = {
  data: [
    {
      id: 1,
      actorId: 7,
      actorRole: "assistant",
      facultyId: 2,
      action: "login" as const,
      entityType: null,
      entityId: null,
      meta: null,
      createdAt: "2026-01-01T00:00:00.000Z",
    },
  ],
  total: 1,
  page: 1,
  limit: 50,
  totalPages: 1,
};

const assistantToken = () => signToken({ sub: 7, email: "assistant@example.com", role: "assistant" });
const superAdminToken = () => signToken({ sub: 1, email: "admin@example.com", role: "super_admin" });
const facultyManagerToken = (facultyId: number | null = 2) =>
  signToken({ sub: 9, email: "fm@example.com", role: "faculty_manager", facultyId });

test("auditGetAll: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/audit");

  assert.equal(res.status, 401);
});

test("auditGetAll: a non-super_admin role is rejected with 403", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/audit", {
    headers: { authorization: `Bearer ${assistantToken()}` },
  });

  assert.equal(res.status, 403);
});

test("auditGetAll: a super_admin gets a schema-valid page as 200", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/audit", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { data: Array<{ id: number }> };
  assert.equal(body.data[0]?.id, 1);
});

test("auditGetAll: page/limit/action/universityId/facultyId query params are coerced and forwarded", async () => {
  let received: Record<string, unknown> = {};
  const app = await buildApp({
    getAll: async (query) => {
      received = query;
      return { ok: true, value: samplePage };
    },
  });

  await app.request("/audit?page=2&limit=25&action=login&universityId=3&facultyId=4", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.deepEqual(received, { page: 2, limit: 25, action: "login", universityId: 3, facultyId: 4 });
});

test("auditGetAll: omitted query params default to page=1/limit=50 with no filters", async () => {
  let received: Record<string, unknown> = {};
  const app = await buildApp({
    getAll: async (query) => {
      received = query;
      return { ok: true, value: samplePage };
    },
  });

  await app.request("/audit", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.deepEqual(received, { page: 1, limit: 50 });
});

test("auditGetAll: an invalid action value is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/audit?action=not-a-real-action", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 400);
});

test("auditGetAll: a limit above 100 is rejected with 400", async () => {
  const app = await buildApp({ getAll: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/audit?limit=101", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 400);
});

test("auditGetAll: an invalid response shape (non-numeric id) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getAll: async () => ({
      ok: true,
      value: { ...samplePage, data: [{ ...samplePage.data[0], id: "x" as never }] },
    }),
  });

  const res = await app.request("/audit", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 500);
});

test("auditGetAll: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ getAll: async () => Err("boom", 500) });

  const res = await app.request("/audit", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 500);
});

test("auditGetForFaculty: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getForFaculty: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/audit/my-faculty");

  assert.equal(res.status, 401);
});

test("auditGetForFaculty: a non-faculty_manager role is rejected with 403", async () => {
  const app = await buildApp({ getForFaculty: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/audit/my-faculty", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 403);
});

test("auditGetForFaculty: a faculty_manager gets a schema-valid page as 200", async () => {
  const app = await buildApp({ getForFaculty: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/audit/my-faculty", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { data: Array<{ id: number }> };
  assert.equal(body.data[0]?.id, 1);
});

test("auditGetForFaculty: a faculty_manager without a facultyId in the token gets the existing 403 ACCESS_DENIED error", async () => {
  const app = await buildApp({ getForFaculty: async () => ({ ok: true, value: samplePage }) });

  const res = await app.request("/audit/my-faculty", {
    headers: { authorization: `Bearer ${facultyManagerToken(null)}` },
  });

  assert.equal(res.status, 403);
  const body = (await res.json()) as { code?: string };
  assert.equal(body.code, "ACCESS_DENIED");
});

test("auditGetForFaculty: page/limit/action query params are coerced and forwarded, scoped to the manager's faculty", async () => {
  let receivedFacultyId: number | undefined;
  let receivedQuery: Record<string, unknown> = {};
  const app = await buildApp({
    getForFaculty: async (facultyId, query) => {
      receivedFacultyId = facultyId;
      receivedQuery = query;
      return { ok: true, value: samplePage };
    },
  });

  await app.request("/audit/my-faculty?page=2&limit=10&action=logout", {
    headers: { authorization: `Bearer ${facultyManagerToken(5)}` },
  });

  assert.equal(receivedFacultyId, 5);
  assert.deepEqual(receivedQuery, { page: 2, limit: 10, action: "logout" });
});

test("auditGetForFaculty: an invalid response shape (non-numeric id) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getForFaculty: async () => ({
      ok: true,
      value: { ...samplePage, data: [{ ...samplePage.data[0], id: "x" as never }] },
    }),
  });

  const res = await app.request("/audit/my-faculty", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 500);
});

test("auditGetForFaculty: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ getForFaculty: async () => Err("boom", 500) });

  const res = await app.request("/audit/my-faculty", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 500);
});

test("auditContractManifest: auditGetAll is now Android-targeted, auditGetForFaculty stays typescript-only", async () => {
  const { auditContractManifest } = await import("../src/Presentation/contracts/audit/auditContracts");

  assert.equal(auditContractManifest.routes.length, 2);
  for (const route of auditContractManifest.routes) {
    if (route.operationId === "auditGetAll") {
      assert.deepEqual(route.clientTargets, ["typescript", "android"]);
    } else {
      assert.deepEqual(route.clientTargets, ["typescript"]);
    }
  }
});
