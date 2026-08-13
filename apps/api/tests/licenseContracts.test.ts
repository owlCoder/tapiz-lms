import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { ILicenseService } from "../src/Domain/services/license/ILicenseService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(licenseService: Partial<ILicenseService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createLicenseRouter } = await import("../src/presentation/routes/license/licenseRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/licenses", createLicenseRouter(licenseService as ILicenseService));
  return app;
}

const fmToken = (facultyId = 3, sub = 1) =>
  signToken({ sub, email: "fm@example.com", role: "faculty_manager", facultyId });
const studentToken = (sub = 5) => signToken({ sub, email: "student@example.com", role: "student", facultyId: 3 });
const studentTokenNoFaculty = (sub = 5) => signToken({ sub, email: "student@example.com", role: "student" });

const sampleSnapshot = {
  plan: "starter" as const,
  licenseId: null,
  licenseActive: false,
  licenseExpiresAt: null,
  status: "none" as const,
  isTrial: false,
  graceUntil: null,
};

const sampleLicense = {
  id: 9,
  key: "ABC123",
  plan: "pro" as const,
  status: "active" as const,
  maxSubjects: null,
  maxStorageBytes: null,
  boundType: "faculty" as const,
  boundId: 3,
  boundName: null,
  issuedToEmail: null,
  notes: null,
  discountNote: null,
  isTrial: false,
  trialDays: null,
  issuedBy: null,
  issuedAt: new Date("2026-01-01T00:00:00.000Z"),
  activatedAt: new Date("2026-01-01T00:00:00.000Z"),
  expiresAt: null,
  revokedAt: null,
  revokedReason: null,
  supersedesLicenseId: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

test("licenseCurrent: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getOrSyncCurrentForBinding: async () => ({ ok: true, value: sampleSnapshot }) });

  const res = await app.request("/licenses/current");

  assert.equal(res.status, 401);
});

test("licenseCurrent: missing facultyId and universityId is rejected with 400 NO_FACULTY_ASSIGNED", async () => {
  const app = await buildApp({ getOrSyncCurrentForBinding: async () => ({ ok: true, value: sampleSnapshot }) });

  const res = await app.request("/licenses/current", {
    headers: { authorization: `Bearer ${studentTokenNoFaculty()}` },
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "NO_FACULTY_ASSIGNED");
});

test("licenseCurrent: a student (non-faculty_manager) gets the bare snapshot as 200", async () => {
  const app = await buildApp({ getOrSyncCurrentForBinding: async () => ({ ok: true, value: sampleSnapshot }) });

  const res = await app.request("/licenses/current", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Record<string, unknown>;
  assert.equal(body.plan, "starter");
  assert.equal("activationId" in body, false);
});

test("licenseCurrent: a faculty_manager with a resolved licenseId gets activationId/licenseKey as 200", async () => {
  const app = await buildApp({
    getOrSyncCurrentForBinding: async () => ({
      ok: true,
      value: { ...sampleSnapshot, licenseId: 9, status: "active", licenseActive: true },
    }),
    getLicense: async () => ({ ok: true, value: sampleLicense }),
  });

  const res = await app.request("/licenses/current", {
    headers: { authorization: `Bearer ${fmToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { activationId: number; licenseKey: string };
  assert.equal(body.activationId, 9);
  assert.equal(body.licenseKey, "ABC123");
});

test("licenseCurrent: a faculty_manager whose license lookup fails falls back to the bare snapshot as 200", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({
    getOrSyncCurrentForBinding: async () => ({
      ok: true,
      value: { ...sampleSnapshot, licenseId: 9, status: "active", licenseActive: true },
    }),
    getLicense: async () => Err("not found", 404),
  });

  const res = await app.request("/licenses/current", {
    headers: { authorization: `Bearer ${fmToken()}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as Record<string, unknown>;
  assert.equal("activationId" in body, false);
});

test("licenseCurrent: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getOrSyncCurrentForBinding: async () => ({
      ok: true,
      value: { ...sampleSnapshot, licenseId: "x" as never, status: "active", licenseActive: true },
    }),
    getLicense: async () => ({ ok: true, value: sampleLicense }),
  });

  const res = await app.request("/licenses/current", {
    headers: { authorization: `Bearer ${fmToken()}` },
  });

  assert.equal(res.status, 500);
});

test("licenseCurrent: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ getOrSyncCurrentForBinding: async () => Err("boom", 500) });

  const res = await app.request("/licenses/current", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 500);
});

test("licenseActivate: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ activateLicense: async () => ({ ok: true, value: { license: sampleLicense, message: "ok" } }) });

  const res = await app.request("/licenses/activate", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ key: "ABC123" }),
  });

  assert.equal(res.status, 401);
});

test("licenseActivate: a non-faculty_manager role is rejected with 403", async () => {
  const app = await buildApp({ activateLicense: async () => ({ ok: true, value: { license: sampleLicense, message: "ok" } }) });

  const res = await app.request("/licenses/activate", {
    method: "POST",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ key: "ABC123" }),
  });

  assert.equal(res.status, 403);
});

test("licenseActivate: missing facultyId is rejected with 400 NO_FACULTY_ASSIGNED", async () => {
  const app = await buildApp({ activateLicense: async () => ({ ok: true, value: { license: sampleLicense, message: "ok" } }) });
  const tokenNoFaculty = signToken({ sub: 1, email: "fm@example.com", role: "faculty_manager" });

  const res = await app.request("/licenses/activate", {
    method: "POST",
    headers: { authorization: `Bearer ${tokenNoFaculty}`, "content-type": "application/json" },
    body: JSON.stringify({ key: "ABC123" }),
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "NO_FACULTY_ASSIGNED");
});

test("licenseActivate: an empty key is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ activateLicense: async () => ({ ok: true, value: { license: sampleLicense, message: "ok" } }) });

  const res = await app.request("/licenses/activate", {
    method: "POST",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ key: "" }),
  });

  assert.equal(res.status, 400);
});

test("licenseActivate: a faculty_manager activates with key bound to their own facultyId, gets 200", async () => {
  let received: unknown;
  const app = await buildApp({
    activateLicense: async (input) => {
      received = input;
      return { ok: true, value: { license: sampleLicense, message: "Licenca je aktivirana" } };
    },
  });

  const res = await app.request("/licenses/activate", {
    method: "POST",
    headers: { authorization: `Bearer ${fmToken(3)}`, "content-type": "application/json" },
    body: JSON.stringify({ key: "ABC123" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { message: string; license: { key: string } };
  assert.equal(body.message, "Licenca je aktivirana");
  assert.equal(body.license.key, "ABC123");
  assert.deepEqual(received, { key: "ABC123", boundType: "faculty", boundId: 3 });
});

test("licenseActivate: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    activateLicense: async () => ({ ok: true, value: { license: { ...sampleLicense, id: "x" as never }, message: "ok" } }),
  });

  const res = await app.request("/licenses/activate", {
    method: "POST",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ key: "ABC123" }),
  });

  assert.equal(res.status, 500);
});

test("licenseActivate: a service error surfaces with its mapped status code (e.g. LICENSE_NOT_FOUND)", async () => {
  const { ErrCode } = await import("../src/shared/result");
  const { MessageCode } = await import("../src/shared/errorCode");
  const app = await buildApp({ activateLicense: async () => ErrCode(MessageCode.LICENSE_NOT_FOUND) });

  const res = await app.request("/licenses/activate", {
    method: "POST",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ key: "ABC123" }),
  });

  assert.equal(res.status, 404);
});

test("licenseContractManifest: licenseCurrent is typescript+android, licenseActivate is typescript-only", async () => {
  const { licenseContractManifest } = await import("../src/presentation/contracts/license/licenseContracts");

  assert.equal(licenseContractManifest.routes.length, 2);
  const current = licenseContractManifest.routes.find((r) => r.operationId === "licenseCurrent");
  const activate = licenseContractManifest.routes.find((r) => r.operationId === "licenseActivate");
  assert.deepEqual(current?.clientTargets, ["typescript", "android"]);
  assert.deepEqual(activate?.clientTargets, ["typescript"]);
});
