import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { ILicenseService } from "../src/Domain/services/license/ILicenseService";
import type { License } from "../src/Domain/models/License";

process.env.JWT_SECRET = "test-secret";
process.env.CRON_SECRET = "test-cron-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(licenseService: Partial<ILicenseService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createAdminLicenseRouter } = await import("../src/presentation/routes/admin/adminLicenseRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/admin/licenses", createAdminLicenseRouter(licenseService as ILicenseService));
  return app;
}

const superAdminToken = (sub = 1) => signToken({ sub, email: "admin@example.com", role: "super_admin" });
const facultyManagerToken = (sub = 2) => signToken({ sub, email: "fm@example.com", role: "faculty_manager", facultyId: 3 });

const sampleLicense: License = {
  id: 5,
  key: "TAPIZ-XXXX-YYYY",
  plan: "pro",
  status: "active",
  maxSubjects: null,
  maxStorageBytes: null,
  boundType: "faculty",
  boundId: 3,
  boundName: "Fakultet",
  issuedToEmail: "fakultet@example.com",
  notes: null,
  discountNote: null,
  isTrial: false,
  trialDays: null,
  issuedBy: 1,
  issuedAt: new Date("2026-01-01T00:00:00.000Z"),
  activatedAt: new Date("2026-01-02T00:00:00.000Z"),
  expiresAt: new Date("2027-01-01T00:00:00.000Z"),
  revokedAt: null,
  revokedReason: null,
  supersedesLicenseId: null,
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z"),
};

test("licenseAdminList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ listLicenses: async () => ({ ok: true, value: [sampleLicense] }) });

  const res = await app.request("/admin/licenses");

  assert.equal(res.status, 401);
});

test("licenseAdminList: a non-super_admin role is rejected with 403", async () => {
  const app = await buildApp({ listLicenses: async () => ({ ok: true, value: [sampleLicense] }) });

  const res = await app.request("/admin/licenses", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 403);
});

test("licenseAdminList: a super_admin gets a schema-valid license array as 200", async () => {
  const app = await buildApp({ listLicenses: async () => ({ ok: true, value: [sampleLicense] }) });

  const res = await app.request("/admin/licenses", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
});

test("licenseAdminIssue: a super_admin issues a license, gets 201", async () => {
  const app = await buildApp({
    issueLicense: async () => ({ ok: true, value: { license: sampleLicense, message: "Licenca izdata" } }),
  });

  const res = await app.request("/admin/licenses", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ plan: "pro" }),
  });

  assert.equal(res.status, 201);
});

test("licenseAdminActivate: /activate is not swallowed by the /:id route (route array order wins)", async () => {
  let getCalled = false;
  const app = await buildApp({
    adminActivateLicense: async () => ({ ok: true, value: { license: sampleLicense, message: "Aktivirano" } }),
    getLicense: async () => {
      getCalled = true;
      return { ok: true, value: sampleLicense };
    },
  });

  const res = await app.request("/admin/licenses/activate", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ key: "TAPIZ-XXXX-YYYY", boundType: "faculty", boundId: 3 }),
  });

  assert.equal(res.status, 200);
  assert.equal(getCalled, false);
});

test("licenseAdminGet: a numeric id resolves the /:id route", async () => {
  const app = await buildApp({ getLicense: async () => ({ ok: true, value: sampleLicense }) });

  const res = await app.request("/admin/licenses/5", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
});

test("licenseAdminRevoke: revoking a license returns the action result as 200", async () => {
  const app = await buildApp({
    revokeLicense: async () => ({ ok: true, value: { license: { ...sampleLicense, status: "revoked" }, message: "Opozvano" } }),
  });

  const res = await app.request("/admin/licenses/5/revoke", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ reason: "test" }),
  });

  assert.equal(res.status, 200);
});

test("licenseAdminUpgrade: upgrading a license returns 201", async () => {
  const app = await buildApp({
    upgradeLicense: async () => ({ ok: true, value: { license: sampleLicense, message: "Nadograđeno" } }),
  });

  const res = await app.request("/admin/licenses/5/upgrade", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ plan: "institution" }),
  });

  assert.equal(res.status, 201);
});

test("expire-due: without the CRON_SECRET bearer is rejected with 401 (stays outside the contract manifest)", async () => {
  const app = await buildApp({ expireDueLicenses: async () => ({ ok: true, value: [] }) });

  const res = await app.request("/admin/licenses/expire-due", { method: "POST" });

  assert.equal(res.status, 401);
});

test("expire-due: with the correct CRON_SECRET bearer succeeds even without a user JWT", async () => {
  const app = await buildApp({ expireDueLicenses: async () => ({ ok: true, value: [sampleLicense] }) });

  const res = await app.request("/admin/licenses/expire-due", {
    method: "POST",
    headers: { authorization: `Bearer ${process.env.CRON_SECRET}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { expired: number };
  assert.equal(body.expired, 1);
});

test("licenseAdminContractManifest: all 11 routes are super_admin-only and Android-targeted", async () => {
  const { licenseAdminContractManifest } = await import("../src/presentation/contracts/license/licenseAdminContracts");

  assert.equal(licenseAdminContractManifest.routes.length, 11);
  for (const route of licenseAdminContractManifest.routes) {
    assert.deepEqual(route.security, { type: "bearer", roles: ["super_admin"] });
    assert.deepEqual(route.clientTargets, ["typescript", "android"]);
  }
});
