import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import type { IApiUsageService } from "../src/Domain/services/apiUsage/IApiUsageService";
import { setValkeyClient } from "../src/Infrastructure/cache/valkeyClient";

process.env.JWT_SECRET = "test-secret";
before(() => setValkeyClient({ status: "ready", mget: async () => [] } as never));
after(() => setValkeyClient(null));

function token(payload: Record<string, unknown>): string {
  return jwt.sign({ plan: "starter", ...payload }, process.env.JWT_SECRET as string);
}

async function buildApp(service: Partial<IApiUsageService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createApiUsageRouter } = await import("../src/Presentation/routes/apiUsage/apiUsageRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.use("*", (c, next) => {
    c.set("planDefinitionService", { getPlanByName: async () => ({ ok: true, value: { features: ["api_keys"] } }) } as never);
    return next();
  });
  app.route("/api-usage", createApiUsageRouter(service as IApiUsageService));
  return app;
}

const summary = {
  from: new Date("2026-08-01T00:00:00.000Z"),
  to: new Date("2026-08-02T00:00:00.000Z"),
  totals: { requests: 2, success: 1, redirects: 0, clientErrors: 1, serverErrors: 0, latencySumMs: 20, latencyMaxMs: 15, averageLatencyMs: 10 },
  quota: null,
};

test("api usage summary requires an admin bearer token", async () => {
  const app = await buildApp({ getSummary: async () => ({ ok: true, value: summary }) });
  assert.equal((await app.request("/api-usage/summary")).status, 401);
  assert.equal((await app.request("/api-usage/summary", { headers: { authorization: `Bearer ${token({ sub: 3, role: "student" })}` } })).status, 403);
});

test("api usage summary forwards a faculty scope and serializes timestamps", async () => {
  let received: { facultyId?: number; apiKeyId?: number } = {};
  const app = await buildApp({
    getSummary: async (filter) => { received = filter; return { ok: true, value: summary }; },
  });
  const response = await app.request("/api-usage/summary?apiKeyId=7&from=2026-08-01T00:00:00.000Z&to=2026-08-02T00:00:00.000Z", { headers: { authorization: `Bearer ${token({ sub: 9, role: "faculty_manager", facultyId: 4 })}` } });
  assert.equal(response.status, 200);
  assert.equal(received.facultyId, 4);
  assert.equal(received.apiKeyId, 7);
  assert.equal((await response.json()).from, "2026-08-01T00:00:00.000Z");
});

test("api usage rejects reversed or over-wide windows before repository access", async () => {
  let called = false;
  const app = await buildApp({ getSummary: async () => { called = true; return { ok: true, value: summary }; } });
  const response = await app.request("/api-usage/summary?from=2026-08-02T00:00:00.000Z&to=2026-08-01T00:00:00.000Z", { headers: { authorization: `Bearer ${token({ sub: 1, role: "super_admin" })}` } });
  assert.equal(response.status, 400);
  assert.equal(called, false);
});
