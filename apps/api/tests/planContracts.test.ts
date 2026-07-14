import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { IPlanDefinitionService } from "../src/Domain/services/plan/IPlanDefinitionService";
import type { PlanDefinition } from "../src/Domain/repositories/plan/IPlanDefinitionRepository";

process.env.JWT_SECRET = "test-secret";

async function buildApp(planDefinitionService: Partial<IPlanDefinitionService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createPlanRouter } = await import("../src/Presentation/routes/plan/planRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/plans", createPlanRouter(planDefinitionService as IPlanDefinitionService));
  return app;
}

const samplePlans: PlanDefinition[] = [
  { id: 1, name: "starter", label: "Starter", features: ["materials", "posts"], maxSubjects: 2, maxStorageBytes: 500 * 1024 * 1024, sortOrder: 0 },
  { id: 2, name: "pro", label: "Pro", features: ["materials", "posts", "notifications"], maxSubjects: null, maxStorageBytes: null, sortOrder: 1 },
];

test("planCatalog: is reachable at the canonical /plans/catalog path with no auth required", async () => {
  const app = await buildApp({ listPlans: async () => ({ ok: true, value: samplePlans }) });
  const res = await app.request("/plans/catalog");
  assert.equal(res.status, 200);
});

test("planCatalog: returns a schema-valid catalog as 200", async () => {
  const app = await buildApp({ listPlans: async () => ({ ok: true, value: samplePlans }) });
  const res = await app.request("/plans/catalog");
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.deepEqual(body.plans, ["starter", "pro"]);
  assert.ok(Array.isArray(body.features));
  assert.deepEqual(body.limits.starter, { maxSubjects: 2, maxStorageBytes: 500 * 1024 * 1024, features: ["materials", "posts"] });
  assert.deepEqual(body.limits.pro, { maxSubjects: null, maxStorageBytes: null, features: ["materials", "posts", "notifications"] });
});

test("planCatalog: a service error surfaces as a 500 with the error message", async () => {
  const app = await buildApp({ listPlans: async () => ({ ok: false, error: "Greška pri učitavanju planova", statusCode: 500 }) });
  const res = await app.request("/plans/catalog");
  assert.equal(res.status, 500);
  const body = await res.json();
  assert.equal(body.message, "Greška pri učitavanju planova");
});
