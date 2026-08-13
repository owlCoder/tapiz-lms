import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import { enableByosStorageSchema } from "../../schemas/storageSettings/storageSettingsSchemas";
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
  responses: withErrors({
    200: { json: storageSettingsStatusResultSchema },
  }, [401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: storageSettingsStatusResultSchema },
  }, [400, 401, 403, 404, 500]),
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
  responses: withErrors({
    200: { json: storageSettingsStatusResultSchema },
  }, [401, 403, 404, 500]),
});

export const storageSettingsContractManifest = defineContractRouter({
  prefix: "/storage-settings",
  routes: [storageSettingsCurrentContract, storageSettingsEnableByosContract, storageSettingsDisableByosContract],
});
