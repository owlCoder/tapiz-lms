import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IStorageSettingsService } from "../src/Domain/services/storageSettings/IStorageSettingsService";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

// requireFeature("byos_storage") reads c.get("planDefinitionService") — same fake/wiring
// pattern as knowledgePracticalContracts.test.ts/materialContracts.test.ts.
function fakePlanDefinitionService(features: string[]): IPlanDefinitionService {
  return {
    listPlans: async () => ({ ok: true, value: [] }),
    getPlan: async () => ({ ok: true, value: null }),
    getPlanByName: async () => ({ ok: true, value: { id: 1, name: "institution", features } as never }),
    createPlan: async () => ({ ok: true, value: {} as never }),
    updatePlan: async () => ({ ok: true, value: {} as never }),
  };
}

async function buildApp(
  storageSettingsService: Partial<IStorageSettingsService>,
  planFeatures: string[] = ["byos_storage"],
) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createStorageSettingsRouter } = await import("../src/Presentation/routes/storageSettings/storageSettingsRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", async (c, next) => {
    c.set("planDefinitionService", fakePlanDefinitionService(planFeatures));
    await next();
  });
  app.route("/storage-settings", createStorageSettingsRouter(storageSettingsService as IStorageSettingsService));
  return app;
}

const fmToken = (facultyId = 3, sub = 1) =>
  signToken({ sub, email: "fm@example.com", role: "faculty_manager", facultyId });
const fmTokenNoFaculty = (sub = 1) => signToken({ sub, email: "fm@example.com", role: "faculty_manager" });
const studentToken = (sub = 5) => signToken({ sub, email: "student@example.com", role: "student", facultyId: 3 });

const disabledStatus = { byosStorageEnabled: false, byosStorageProviderId: null };
const enabledStatus = { byosStorageEnabled: true, byosStorageProviderId: "byos-faculty-3" };

const enableBody = {
  endpoint: "https://s3.example.com",
  region: "eu-central-1",
  bucket: "my-bucket",
  accessKeyId: "AKIAEXAMPLE",
  secretAccessKey: "supersecret",
};

test("storageSettingsCurrent: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ getStatus: async () => ({ ok: true, value: disabledStatus }) });

  const res = await app.request("/storage-settings/current");

  assert.equal(res.status, 401);
});

test("storageSettingsCurrent: a student role is rejected with 403 (route only allows faculty_manager/super_admin)", async () => {
  const app = await buildApp({ getStatus: async () => ({ ok: true, value: disabledStatus }) });

  const res = await app.request("/storage-settings/current", {
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("storageSettingsCurrent: a faculty_manager on a plan without byos_storage is rejected with 403 (plan gate)", async () => {
  const app = await buildApp({ getStatus: async () => ({ ok: true, value: disabledStatus }) }, ["mail"]);

  const res = await app.request("/storage-settings/current", {
    headers: { authorization: `Bearer ${fmToken()}` },
  });

  assert.equal(res.status, 403);
});

test("storageSettingsCurrent: missing facultyId is rejected with 400 NO_FACULTY_ASSIGNED", async () => {
  const app = await buildApp({ getStatus: async () => ({ ok: true, value: disabledStatus }) });

  const res = await app.request("/storage-settings/current", {
    headers: { authorization: `Bearer ${fmTokenNoFaculty()}` },
  });

  assert.equal(res.status, 400);
  const body = (await res.json()) as { code: string };
  assert.equal(body.code, "NO_FACULTY_ASSIGNED");
});

test("storageSettingsCurrent: an institution-plan faculty_manager gets the schema-valid status as 200 (default: disabled)", async () => {
  let receivedBound: unknown;
  const app = await buildApp({
    getStatus: async (boundType, boundId) => {
      receivedBound = { boundType, boundId };
      return { ok: true, value: disabledStatus };
    },
  });

  const res = await app.request("/storage-settings/current", {
    headers: { authorization: `Bearer ${fmToken(3)}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { byosStorageEnabled: boolean; byosStorageProviderId: string | null };
  assert.equal(body.byosStorageEnabled, false);
  assert.equal(body.byosStorageProviderId, null);
  assert.deepEqual(receivedBound, { boundType: "faculty", boundId: 3 });
});

test("storageSettingsCurrent: an invalid response shape is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getStatus: async () => ({ ok: true, value: { byosStorageEnabled: "yes" as never, byosStorageProviderId: null } }),
  });

  const res = await app.request("/storage-settings/current", {
    headers: { authorization: `Bearer ${fmToken()}` },
  });

  assert.equal(res.status, 500);
});

test("storageSettingsCurrent: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ getStatus: async () => Err("Fakultet nije pronađen", 404) });

  const res = await app.request("/storage-settings/current", {
    headers: { authorization: `Bearer ${fmToken()}` },
  });

  assert.equal(res.status, 404);
});

test("storageSettingsEnableByos: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ enableByosStorage: async () => ({ ok: true, value: enabledStatus }) });

  const res = await app.request("/storage-settings/byos", {
    method: "PUT",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(enableBody),
  });

  assert.equal(res.status, 401);
});

test("storageSettingsEnableByos: a student role is rejected with 403", async () => {
  const app = await buildApp({ enableByosStorage: async () => ({ ok: true, value: enabledStatus }) });

  const res = await app.request("/storage-settings/byos", {
    method: "PUT",
    headers: { authorization: `Bearer ${studentToken()}`, "content-type": "application/json" },
    body: JSON.stringify(enableBody),
  });

  assert.equal(res.status, 403);
});

test("storageSettingsEnableByos: a faculty_manager on a plan without byos_storage is rejected with 403 (plan gate)", async () => {
  const app = await buildApp({ enableByosStorage: async () => ({ ok: true, value: enabledStatus }) }, ["mail"]);

  const res = await app.request("/storage-settings/byos", {
    method: "PUT",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify(enableBody),
  });

  assert.equal(res.status, 403);
});

test("storageSettingsEnableByos: a missing required field (e.g. secretAccessKey) is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ enableByosStorage: async () => ({ ok: true, value: enabledStatus }) });

  const { secretAccessKey: _omit, ...incompleteBody } = enableBody;
  const res = await app.request("/storage-settings/byos", {
    method: "PUT",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify(incompleteBody),
  });

  assert.equal(res.status, 400);
});

test("storageSettingsEnableByos: an institution-plan faculty_manager enables BYOS, gets 200 with the new provider id", async () => {
  let received: unknown;
  const app = await buildApp({
    enableByosStorage: async (boundType, boundId, input) => {
      received = { boundType, boundId, input };
      return { ok: true, value: enabledStatus };
    },
  });

  const res = await app.request("/storage-settings/byos", {
    method: "PUT",
    headers: { authorization: `Bearer ${fmToken(3)}`, "content-type": "application/json" },
    body: JSON.stringify(enableBody),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { byosStorageEnabled: boolean; byosStorageProviderId: string | null };
  assert.equal(body.byosStorageEnabled, true);
  assert.equal(body.byosStorageProviderId, "byos-faculty-3");
  assert.deepEqual(received, {
    boundType: "faculty",
    boundId: 3,
    input: { ...enableBody, migrateExisting: false },
  });
});

test("storageSettingsEnableByos: migrateExisting defaults to false when omitted, passes through true when provided", async () => {
  let received: unknown;
  const app = await buildApp({
    enableByosStorage: async (_boundType, _boundId, input) => {
      received = input;
      return { ok: true, value: enabledStatus };
    },
  });

  const res = await app.request("/storage-settings/byos", {
    method: "PUT",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ ...enableBody, migrateExisting: true }),
  });

  assert.equal(res.status, 200);
  assert.deepEqual(received, { ...enableBody, migrateExisting: true });
});

test("storageSettingsEnableByos: a service error (e.g. storage service outage) surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ enableByosStorage: async () => Err("Nije moguće povezati storage servis.", 500) });

  const res = await app.request("/storage-settings/byos", {
    method: "PUT",
    headers: { authorization: `Bearer ${fmToken()}`, "content-type": "application/json" },
    body: JSON.stringify(enableBody),
  });

  assert.equal(res.status, 500);
});

test("storageSettingsDisableByos: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ disableByosStorage: async () => ({ ok: true, value: disabledStatus }) });

  const res = await app.request("/storage-settings/byos", { method: "DELETE" });

  assert.equal(res.status, 401);
});

test("storageSettingsDisableByos: a student role is rejected with 403", async () => {
  const app = await buildApp({ disableByosStorage: async () => ({ ok: true, value: disabledStatus }) });

  const res = await app.request("/storage-settings/byos", {
    method: "DELETE",
    headers: { authorization: `Bearer ${studentToken()}` },
  });

  assert.equal(res.status, 403);
});

test("storageSettingsDisableByos: an institution-plan faculty_manager disables BYOS, gets 200 reverted to shared storage", async () => {
  let receivedBound: unknown;
  const app = await buildApp({
    disableByosStorage: async (boundType, boundId) => {
      receivedBound = { boundType, boundId };
      return { ok: true, value: disabledStatus };
    },
  });

  const res = await app.request("/storage-settings/byos", {
    method: "DELETE",
    headers: { authorization: `Bearer ${fmToken(3)}` },
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as { byosStorageEnabled: boolean; byosStorageProviderId: string | null };
  assert.equal(body.byosStorageEnabled, false);
  assert.equal(body.byosStorageProviderId, null);
  assert.deepEqual(receivedBound, { boundType: "faculty", boundId: 3 });
});

test("storageSettingsDisableByos: a service error surfaces with its mapped status code", async () => {
  const { Err } = await import("../src/shared/result");
  const app = await buildApp({ disableByosStorage: async () => Err("Nije moguće ukloniti storage podešavanje.", 500) });

  const res = await app.request("/storage-settings/byos", {
    method: "DELETE",
    headers: { authorization: `Bearer ${fmToken()}` },
  });

  assert.equal(res.status, 500);
});

test("storageSettingsContractManifest: all 3 routes require byos_storage feature, are institution-plan-gated, typescript-only", async () => {
  const { storageSettingsContractManifest } = await import("../src/Presentation/contracts/storageSettings/storageSettingsContracts");

  assert.equal(storageSettingsContractManifest.routes.length, 3);
  for (const route of storageSettingsContractManifest.routes) {
    assert.deepEqual(route.requiredFeatures, ["byos_storage"]);
    assert.deepEqual(route.security, { type: "bearer", roles: ["faculty_manager", "super_admin"] });
    assert.deepEqual(route.clientTargets, ["typescript"]);
  }
});
