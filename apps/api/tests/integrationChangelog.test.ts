import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import { ApiContractService } from "../src/Application/services/apiContract/ApiContractService";
import type { IApiContractRepository } from "../src/Domain/repositories/apiContract/IApiContractRepository";
import type { IApiKeyService } from "../src/Domain/services/apiKey/IApiKeyService";
import type { IIntegrationService } from "../src/Domain/services/integration/IIntegrationService";
import type { ApiContractChange, ApiContractVersion } from "../src/Domain/models/ApiContractVersion";
import { Ok } from "../src/shared/result";

const at = new Date("2026-03-01T10:00:00.000Z");

test("public integration changelog keeps its response shape", async () => {
  process.env.JWT_SECRET = "test-secret";
  const { createIntegrationRouter } = await import("../src/presentation/routes/integration/integrationRoutes");
  const version: ApiContractVersion = {
    id: 1, slug: "integrations", version: "v1", status: "current", releaseAt: at, deprecationAt: null, sunsetAt: null,
    migrationUrl: null, notes: "First release", createdBy: 1, updatedBy: 1, createdAt: at, updatedAt: at,
  };
  const change: ApiContractChange = {
    id: 5, versionId: 1, path: "/integrations/v1/students", field: null, changeType: "added", breaking: false,
    summary: "Student roster endpoint", migrationNotes: null, createdAt: at,
  };
  const repo: IApiContractRepository = {
    listVersions: async () => Ok([version]),
    listChanges: async (versionId) => Ok(versionId === 1 ? [change] : []),
  };
  const app = new Hono();
  app.route("/integrations/v1", createIntegrationRouter({} as IIntegrationService, {} as IApiKeyService, new ApiContractService(repo)));

  const response = await app.request("/integrations/v1/meta/changelog");
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), [{
    id: 1, slug: "integrations", version: "v1", status: "current", releaseAt: at.toISOString(), deprecationAt: null,
    sunsetAt: null, migrationUrl: null, notes: "First release", createdAt: at.toISOString(), updatedAt: at.toISOString(),
    changes: [{
      id: 5, versionId: 1, path: "/integrations/v1/students", field: null, changeType: "added", breaking: false,
      summary: "Student roster endpoint", migrationNotes: null, createdAt: at.toISOString(),
    }],
  }]);
});
