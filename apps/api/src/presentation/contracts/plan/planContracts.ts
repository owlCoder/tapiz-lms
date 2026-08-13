import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { planCatalogResultSchema } from "./planResponses";

export const planCatalogContract = defineContract({
  operationId: "planCatalog",
  tags: ["plan"],
  method: "get",
  path: "/catalog",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: planCatalogResultSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const planContractManifest = defineContractRouter({
  prefix: "/plans",
  routes: [planCatalogContract],
});
