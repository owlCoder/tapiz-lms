import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { enableByosStorageSchema } from "../../schemas/storageSettingsSchemas";
import { storageSettingsStatusResultSchema } from "./storageSettingsResponses";

// Institution plan only (requiredFeatures: ["byos_storage"] — this feature key is
// intentionally absent from the starter/pro feature lists in Domain/plan/planCatalog.ts,
// so requireFeature() rejects every plan except institution, same pattern as sso/sla).
export const storageSettingsCurrentContract = defineContract({
  operationId: "storageSettingsCurrent",
  tags: ["storageSettings"],
  method: "get",
  path: "/current",
  security: { type: "bearer", roles: ["faculty_manager", "super_admin"] },
  requiredFeatures: ["byos_storage"],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: storageSettingsStatusResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const storageSettingsEnableByosContract = defineContract({
  operationId: "storageSettingsEnableByos",
  tags: ["storageSettings"],
  method: "put",
  path: "/byos",
  security: { type: "bearer", roles: ["faculty_manager", "super_admin"] },
  requiredFeatures: ["byos_storage"],
  clientTargets: ["typescript"],
  request: { body: enableByosStorageSchema, contentType: "application/json" },
  responses: {
    200: { json: storageSettingsStatusResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const storageSettingsDisableByosContract = defineContract({
  operationId: "storageSettingsDisableByos",
  tags: ["storageSettings"],
  method: "delete",
  path: "/byos",
  security: { type: "bearer", roles: ["faculty_manager", "super_admin"] },
  requiredFeatures: ["byos_storage"],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: storageSettingsStatusResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const storageSettingsContractManifest = defineContractRouter({
  prefix: "/storage-settings",
  routes: [storageSettingsCurrentContract, storageSettingsEnableByosContract, storageSettingsDisableByosContract],
});
