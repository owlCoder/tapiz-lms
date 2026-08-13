import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";
import type { PlanDefinition } from "../src/Domain/repositories/plan/IPlanDefinitionRepository";

process.env.JWT_SECRET = "test-secret";

function signToken(payload: Record<string, unknown>): string {
  return jwt.sign(payload, process.env.JWT_SECRET as string);
}

async function buildApp(planDefinitionService: Partial<IPlanDefinitionService>) {
  const { errorHandler } = await import("../src/presentation/middleware/errorHandler");
  const { createAdminPlanRouter } = await import("../src/presentation/routes/admin/adminPlanRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/admin/plans", createAdminPlanRouter(planDefinitionService as IPlanDefinitionService));
  return app;
}

const superAdminToken = (sub = 1) => signToken({ sub, email: "admin@example.com", role: "super_admin" });
const facultyManagerToken = (sub = 2) => signToken({ sub, email: "fm@example.com", role: "faculty_manager", facultyId: 3 });

const samplePlan: PlanDefinition = {
  id: 1,
  name: "pro",
  label: "Pro",
  features: ["*"],
  maxSubjects: null,
  maxStorageBytes: null,
  sortOrder: 1,
};

test("planAdminList: without a bearer token is rejected with 401", async () => {
  const app = await buildApp({ listPlans: async () => ({ ok: true, value: [samplePlan] }) });

  const res = await app.request("/admin/plans");

  assert.equal(res.status, 401);
});

test("planAdminList: a non-super_admin role is rejected with 403", async () => {
  const app = await buildApp({ listPlans: async () => ({ ok: true, value: [samplePlan] }) });

  const res = await app.request("/admin/plans", {
    headers: { authorization: `Bearer ${facultyManagerToken()}` },
  });

  assert.equal(res.status, 403);
});

test("planAdminList: a super_admin gets a schema-valid plan array as 200", async () => {
  const app = await buildApp({ listPlans: async () => ({ ok: true, value: [samplePlan] }) });

  const res = await app.request("/admin/plans", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body, [samplePlan]);
});

test("planAdminGet: an existing plan returns 200", async () => {
  const app = await buildApp({ getPlan: async () => ({ ok: true, value: samplePlan }) });

  const res = await app.request("/admin/plans/1", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 200);
});

test("planAdminGet: a missing plan surfaces the legacy 404 message shape", async () => {
  const app = await buildApp({ getPlan: async () => ({ ok: true, value: null }) });

  const res = await app.request("/admin/plans/999", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 404);
  const body = (await res.json()) as { message: string };
  assert.equal(body.message, "Plan nije pronađen");
});

test("planAdminGet: a non-numeric id path param is rejected with 400", async () => {
  const app = await buildApp({ getPlan: async () => ({ ok: true, value: samplePlan }) });

  const res = await app.request("/admin/plans/abc", {
    headers: { authorization: `Bearer ${superAdminToken()}` },
  });

  assert.equal(res.status, 400);
});

test("planAdminCreate: a super_admin creates a plan, gets 201", async () => {
  let received: unknown;
  const app = await buildApp({
    createPlan: async (data) => {
      received = data;
      return { ok: true, value: samplePlan };
    },
  });

  const res = await app.request("/admin/plans", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "pro", label: "Pro", features: ["*"] }),
  });

  assert.equal(res.status, 201);
  assert.deepEqual(received, { name: "pro", label: "Pro", features: ["*"] });
});

test("planAdminCreate: an invalid feature key is rejected with 400 before reaching the service", async () => {
  const app = await buildApp({ createPlan: async () => ({ ok: true, value: samplePlan }) });

  const res = await app.request("/admin/plans", {
    method: "POST",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ name: "pro", label: "Pro", features: ["not_a_real_feature"] }),
  });

  assert.equal(res.status, 400);
});

test("planAdminUpdate: a super_admin updates a plan, gets 200", async () => {
  const app = await buildApp({ updatePlan: async () => ({ ok: true, value: { ...samplePlan, label: "Pro+" } }) });

  const res = await app.request("/admin/plans/1", {
    method: "PUT",
    headers: { authorization: `Bearer ${superAdminToken()}`, "content-type": "application/json" },
    body: JSON.stringify({ label: "Pro+" }),
  });

  assert.equal(res.status, 200);
  const body = (await res.json()) as PlanDefinition;
  assert.equal(body.label, "Pro+");
});

test("planAdminContractManifest: all 4 routes are super_admin-only and Android-targeted", async () => {
  const { planAdminContractManifest } = await import("../src/presentation/contracts/plan/planAdminContracts");

  assert.equal(planAdminContractManifest.routes.length, 4);
  for (const route of planAdminContractManifest.routes) {
    assert.deepEqual(route.security, { type: "bearer", roles: ["super_admin"] });
    assert.deepEqual(route.clientTargets, ["typescript", "android"]);
  }
});
