import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { IIntegrationService } from "../src/Domain/services/integration/IIntegrationService";
import type { IApiKeyService } from "../src/Domain/services/apiKey/IApiKeyService";
import type { IApiContractService } from "../src/Domain/services/apiContract/IApiContractService";
import type { IApiUsageService } from "../src/Domain/services/apiUsage/IApiUsageService";
import { Ok } from "../src/shared/result";

test("integration telemetry records stable operationId/status/latency only", async () => {
  process.env.JWT_SECRET = "test-secret";
  const { createIntegrationRouter } = await import("../src/presentation/routes/integration/integrationRoutes");
  const records: Array<Record<string, unknown>> = [];
  const apiKeyService = { verify: async () => Ok({ apiKeyId: 7, universityId: 1, facultyId: null, scopes: ["students:read"] }) } as unknown as IApiKeyService;
  const integrationService = { getStudents: async () => Ok([]) } as unknown as IIntegrationService;
  const apiContractService = {} as unknown as IApiContractService;
  const usageService = { record: async (input: unknown) => { records.push(input as Record<string, unknown>); return Ok(undefined); } } as unknown as IApiUsageService;
  const app = new Hono();
  app.route("/integrations/v1", createIntegrationRouter(integrationService, apiKeyService, apiContractService, usageService));

  const response = await app.request("/integrations/v1/students?subjectId=12&email=should-not-be-recorded", { headers: { authorization: "Bearer tp_live_test" } });
  assert.equal(response.status, 200);
  await new Promise((resolve) => setTimeout(resolve, 0));
  assert.equal(records.length, 1);
  assert.equal(records[0]?.operationId, ["integration", "Students"].join(""));
  assert.equal(records[0]?.statusClass, "2xx");
  assert.equal(typeof records[0]?.latencySumMs, "number");
  assert.equal(records[0]?.email, undefined);
  assert.equal(records[0]?.url, undefined);
});
