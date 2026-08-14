import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { integrationCatalogResponseSchema } from "./integrationCatalogResponses";

export const integrationCatalogListContract = defineContract({
  operationId: "integrationCatalogList",
  tags: ["integrationCatalog"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: withErrors({ 200: { json: integrationCatalogResponseSchema } }, [401, 403, 500]),
});

export const integrationCatalogContractManifest = defineContractRouter({
  prefix: "/integration-catalog",
  routes: [integrationCatalogListContract],
});
