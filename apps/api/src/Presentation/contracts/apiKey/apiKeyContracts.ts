import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { apiKeyIdParamSchema, apiKeyListQuerySchema, createApiKeySchema } from "../../schemas/apiKey/apiKeySchemas";
import { apiKeyCreatedSchema, apiKeyListSchema, apiKeySchema } from "./apiKeyResponses";

// Admin CRUD for API keys — JWT-auth (faculty_manager/super_admin), separate from the public
// `/integrations/*` surface which is API-key-auth (see `integration/integrationContracts.ts`).

export const apiKeyListContract = defineContract({
  operationId: "apiKeyList",
  tags: ["apiKey"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["faculty_manager", "super_admin"] },
  requiredFeatures: ["api_keys"],
  clientTargets: ["typescript"],
  request: { query: apiKeyListQuerySchema },
  responses: {
    200: { json: apiKeyListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const apiKeyCreateContract = defineContract({
  operationId: "apiKeyCreate",
  tags: ["apiKey"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["faculty_manager", "super_admin"] },
  requiredFeatures: ["api_keys"],
  clientTargets: ["typescript"],
  request: { body: createApiKeySchema, contentType: "application/json" },
  responses: {
    201: { json: apiKeyCreatedSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const apiKeyRevokeContract = defineContract({
  operationId: "apiKeyRevoke",
  tags: ["apiKey"],
  method: "patch",
  path: "/:id/revoke",
  security: { type: "bearer", roles: ["faculty_manager", "super_admin"] },
  requiredFeatures: ["api_keys"],
  clientTargets: ["typescript"],
  request: { params: apiKeyIdParamSchema },
  responses: {
    200: { json: apiKeySchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const apiKeyContractManifest = defineContractRouter({
  prefix: "/api-keys",
  routes: [apiKeyListContract, apiKeyCreateContract, apiKeyRevokeContract],
});
