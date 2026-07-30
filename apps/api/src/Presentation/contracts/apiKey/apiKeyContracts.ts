import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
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
  responses: withErrors({
    200: { json: apiKeyListSchema },
  }, [401, 403, 500]),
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
  responses: withErrors({
    201: { json: apiKeyCreatedSchema },
  }, [400, 401, 403, 500]),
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
  responses: withErrors({
    200: { json: apiKeySchema },
  }, [400, 401, 403, 404, 409, 500]),
});

export const apiKeyContractManifest = defineContractRouter({
  prefix: "/api-keys",
  routes: [apiKeyListContract, apiKeyCreateContract, apiKeyRevokeContract],
});
