import { test } from "node:test";
import assert from "node:assert/strict";
import { Hono } from "hono";
import type { IInstitutionService } from "../src/Domain/services/institution/IInstitutionService";

process.env.JWT_SECRET = "test-secret";

async function buildApp(institutionService: Partial<IInstitutionService>) {
  const { errorHandler } = await import("../src/Presentation/middleware/errorHandler");
  const { createInstitutionRouter } = await import("../src/Presentation/routes/institution/institutionRoutes");
  const app = new Hono();
  app.onError(errorHandler);
  app.route("/institutions", createInstitutionRouter(institutionService as IInstitutionService));
  return app;
}

test("institutionListUniversities: a schema-valid list is returned as 200", async () => {
  const app = await buildApp({
    getAllUniversities: async () => ({
      ok: true,
      value: [
        {
          id: 1,
          name: "University of Test",
          shortName: "UoT",
          city: null,
          country: null,
          contactEmail: null,
          website: null,
          plan: "starter",
          licenseActive: true,
          licenseExpiresAt: null,
          licenseUpdatedAt: null,
          isActive: true,
          createdAt: null,
        },
      ],
    }),
  });

  const res = await app.request("/institutions/universities");

  assert.equal(res.status, 200);
  const body = (await res.json()) as Array<{ id: number }>;
  assert.equal(body[0]?.id, 1);
});

test("institutionListUniversities: an invalid response shape (bad `plan` enum) is rejected, not sent as 200", async () => {
  const app = await buildApp({
    getAllUniversities: async () => ({
      ok: true,
      value: [
        {
          id: 1,
          name: "University of Test",
          shortName: "UoT",
          city: null,
          country: null,
          contactEmail: null,
          website: null,
          // "enterprise" is not in the planSchema enum — simulates a DB/service drift from the contract.
          plan: "enterprise" as never,
          licenseActive: true,
          licenseExpiresAt: null,
          licenseUpdatedAt: null,
          isActive: true,
          createdAt: null,
        },
      ],
    }),
  });

  const res = await app.request("/institutions/universities");

  assert.equal(res.status, 500);
});
