import { defineContract, defineContractRouter, type ContractRequest, type ContractResponses, type RouteContract } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  setStorageFileTypePolicySchema, setStorageLimitsSchema, setStorageQuotaSchema, storageAuditQuerySchema,
  storageQuotaListQuerySchema, storageScopeQuerySchema,
} from "../../schemas/storageAdmin/storageAdminSchemas";
import {
  storageAuditPageSchema, storageBucketUsageSchema, storageFileTypePolicyListSchema, storageFileTypePolicyResultSchema,
  storageLimitsResultSchema, storageQuotaListSchema, storageQuotaResultSchema, storageRuleRemovedSchema,
  storageStatisticsSchema,
} from "./storageAdminResponses";

/** Every route here is for the super admin's storage screens in the web app. */
function adminContract<TId extends string, TRequest extends ContractRequest, TResponses extends ContractResponses>(
  route: Pick<RouteContract<TId, TRequest, TResponses>, "operationId" | "method" | "path" | "request" | "responses">,
) {
  return defineContract<TId, TRequest, TResponses>({
    ...route,
    tags: ["storageAdmin"],
    security: { type: "bearer", roles: ["super_admin"] },
    clientTargets: ["typescript"],
  });
}

const errors = [400, 401, 403, 500] as const;

export const storageQuotaListContract = adminContract({
  operationId: "storageAdminListQuotas",
  method: "get",
  path: "/quotas",
  request: { query: storageQuotaListQuerySchema },
  responses: withErrors({ 200: { json: storageQuotaListSchema } }, errors),
});

export const storageQuotaSetContract = adminContract({
  operationId: "storageAdminSetQuota",
  method: "put",
  path: "/quotas",
  request: { body: setStorageQuotaSchema, contentType: "application/json" },
  responses: withErrors({ 200: { json: storageQuotaResultSchema } }, errors),
});

export const storageQuotaDeleteContract = adminContract({
  operationId: "storageAdminDeleteQuota",
  method: "delete",
  path: "/quotas",
  request: { query: storageScopeQuerySchema },
  responses: withErrors({ 200: { json: storageRuleRemovedSchema } }, errors),
});

export const storageFileTypeListContract = adminContract({
  operationId: "storageAdminListFileTypes",
  method: "get",
  path: "/file-types",
  request: {},
  responses: withErrors({ 200: { json: storageFileTypePolicyListSchema } }, errors),
});

export const storageFileTypeSetContract = adminContract({
  operationId: "storageAdminSetFileTypes",
  method: "put",
  path: "/file-types",
  request: { body: setStorageFileTypePolicySchema, contentType: "application/json" },
  responses: withErrors({ 200: { json: storageFileTypePolicyResultSchema } }, errors),
});

export const storageFileTypeDeleteContract = adminContract({
  operationId: "storageAdminDeleteFileTypes",
  method: "delete",
  path: "/file-types",
  request: { query: storageScopeQuerySchema },
  responses: withErrors({ 200: { json: storageRuleRemovedSchema } }, errors),
});

export const storageStatisticsContract = adminContract({
  operationId: "storageAdminStatistics",
  method: "get",
  path: "/statistics",
  request: {},
  responses: withErrors({ 200: { json: storageStatisticsSchema } }, errors),
});

export const storageAuditContract = adminContract({
  operationId: "storageAdminAudit",
  method: "get",
  path: "/audit",
  request: { query: storageAuditQuerySchema },
  responses: withErrors({ 200: { json: storageAuditPageSchema } }, errors),
});

export const storageUsageContract = adminContract({
  operationId: "storageAdminUsage",
  method: "get",
  path: "/usage",
  request: {},
  responses: withErrors({ 200: { json: storageBucketUsageSchema } }, errors),
});

export const storageLimitsSetContract = adminContract({
  operationId: "storageAdminSetLimits",
  method: "put",
  path: "/limits",
  request: { body: setStorageLimitsSchema, contentType: "application/json" },
  responses: withErrors({ 200: { json: storageLimitsResultSchema } }, errors),
});

export const storageAdminContractManifest = defineContractRouter({
  prefix: "/storage-admin",
  routes: [
    storageQuotaListContract, storageQuotaSetContract, storageQuotaDeleteContract,
    storageFileTypeListContract, storageFileTypeSetContract, storageFileTypeDeleteContract,
    storageStatisticsContract, storageAuditContract, storageUsageContract, storageLimitsSetContract,
  ],
});
