import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { Hono } from "hono";
import { IntegrationService } from "../src/Application/services/integration/IntegrationService";
import type { IIntegrationRepository } from "../src/Domain/repositories/integration/IIntegrationRepository";
import { Ok } from "../src/shared/result";

process.env.JWT_SECRET = "test-secret";

function token(role: "faculty_manager" | "super_admin" | "assistant") {
  return jwt.sign({ sub: 7, role, facultyId: 12, universityId: 3 }, process.env.JWT_SECRET as string);
}

function catalogService() {
  return {
    getCatalog: async () => Ok({
      checkedAt: "2026-08-13T12:00:00.000Z",
      providers: [{
        provider: "email",
        kind: "external_provider",
        capabilityKeys: ["email.delivery"],
        scopes: ["mail:send"],
        configurationState: "configured",
        connectionState: "connected",
        healthStatus: "operational",
        lastCheckedAt: "2026-08-13T12:00:00.000Z",
        lastErrorCode: null,
        credentials: "must-not-ship",
        providerUrl: "https://private.example.test",
      }],
    }),
  };
}

test("integration catalog is restricted to faculty managers and super admins", async () => {
  const { createIntegrationCatalogRouter } = await import("../src/presentation/routes/integration/integrationCatalogRoutes");
  const app = new Hono();
  app.route("/integration-catalog", createIntegrationCatalogRouter(catalogService() as never));

  const manager = await app.request("/integration-catalog", { headers: { authorization: `Bearer ${token("faculty_manager")}` } });
  const admin = await app.request("/integration-catalog", { headers: { authorization: `Bearer ${token("super_admin")}` } });
  const assistant = await app.request("/integration-catalog", { headers: { authorization: `Bearer ${token("assistant")}` } });

  assert.equal(manager.status, 200);
  assert.equal(admin.status, 200);
  assert.equal(assistant.status, 403);
});

test("integration catalog response is redacted by the contract", async () => {
  const { createIntegrationCatalogRouter } = await import("../src/presentation/routes/integration/integrationCatalogRoutes");
  const app = new Hono();
  app.route("/integration-catalog", createIntegrationCatalogRouter(catalogService() as never));

  const response = await app.request("/integration-catalog", { headers: { authorization: `Bearer ${token("super_admin")}` } });
  const body = await response.json() as Record<string, unknown>;
  const serialized = JSON.stringify(body);

  assert.equal(response.status, 200);
  assert.equal(serialized.includes("must-not-ship"), false);
  assert.equal(serialized.includes("private.example.test"), false);
  assert.equal("credentials" in (body.providers as Array<Record<string, unknown>>)[0]!, false);
  assert.deepEqual((body.providers as Array<Record<string, unknown>>)[0]!.scopes, ["mail:send"]);
  assert.deepEqual((body.providers as Array<Record<string, unknown>>)[0]!.capabilityKeys, ["email.delivery"]);
  assert.equal((body.providers as Array<Record<string, unknown>>)[0]!.kind, "external_provider");
});

test("integration service maps existing health snapshots into safe catalog state", async () => {
  const repo = {} as IIntegrationRepository;
  const service = new IntegrationService(repo, {
    getSnapshot: async () => ({
      checkedAt: "2026-08-13T12:00:00.000Z",
      staleAfterSeconds: 180,
      overall: "degraded",
      components: {
        api: { status: "operational", checkMode: "request", detailCode: "responding" },
        database: { status: "operational", checkMode: "readiness", detailCode: "connected" },
        cache: { status: "degraded", checkMode: "readiness", detailCode: "db_fallback" },
        email: { status: "unavailable", checkMode: "readiness", detailCode: "smtp_unreachable" },
        storage: { status: "operational", checkMode: "readiness", detailCode: "provider_reachable" },
        pdf: { status: "unknown", checkMode: "liveness", detailCode: "probe_failed" },
        excel: { status: "operational", checkMode: "liveness", detailCode: "service_responding" },
        calendar: { status: "operational", checkMode: "built_in", detailCode: "local_ics_export" },
      },
    }),
  } as never);

  const result = await service.getCatalog();
  assert.equal(result.ok, true);
  if (!result.ok) return;
  assert.equal(result.value.providers.find((item) => item.provider === "email")?.connectionState, "disconnected");
  assert.equal(result.value.providers.find((item) => item.provider === "email")?.lastErrorCode, "smtp_unreachable");
  assert.equal(result.value.providers.find((item) => item.provider === "pdf")?.connectionState, "unknown");
  assert.equal(result.value.providers.find((item) => item.provider === "calendar")?.lastErrorCode, null);
  assert.equal(result.value.providers.find((item) => item.provider === "calendar")?.kind, "built_in_export");
  assert.equal(result.value.providers.find((item) => item.provider === "calendar")?.configurationState, "not_applicable");
  assert.equal(result.value.providers.find((item) => item.provider === "calendar")?.connectionState, "not_applicable");
});
