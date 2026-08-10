import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  apiUsageAlertParamsSchema,
  apiUsageAlertQuerySchema,
  apiUsageApiKeyParamsSchema,
  apiUsageQuotaBodySchema,
  apiUsageRangeQuerySchema,
} from "../../schemas/apiUsage/apiUsageSchemas";
import {
  apiUsageAlertListSchema,
  apiUsageAlertSchema,
  apiUsageQuotaSchema,
  apiUsageSeriesSchema,
  apiUsageSummarySchema,
} from "./apiUsageResponses";

const adminSecurity = { type: "bearer" as const, roles: ["faculty_manager" as const, "super_admin" as const] };

export const apiUsageSummaryContract = defineContract({
  operationId: "apiUsageSummary",
  tags: ["apiUsage"],
  method: "get",
  path: "/summary",
  security: adminSecurity,
  requiredFeatures: ["api_keys"],
  clientTargets: ["typescript"],
  request: { query: apiUsageRangeQuerySchema },
  responses: withErrors({ 200: { json: apiUsageSummarySchema } }, [400, 401, 403, 500]),
});

export const apiUsageSeriesContract = defineContract({
  operationId: "apiUsageSeries",
  tags: ["apiUsage"],
  method: "get",
  path: "/series",
  security: adminSecurity,
  requiredFeatures: ["api_keys"],
  clientTargets: ["typescript"],
  request: { query: apiUsageRangeQuerySchema },
  responses: withErrors({ 200: { json: apiUsageSeriesSchema } }, [400, 401, 403, 500]),
});

export const apiUsageApiKeyDetailsContract = defineContract({
  operationId: "apiUsageApiKeyDetails",
  tags: ["apiUsage"],
  method: "get",
  path: "/api-keys/:id",
  security: adminSecurity,
  requiredFeatures: ["api_keys"],
  clientTargets: ["typescript"],
  request: { params: apiUsageApiKeyParamsSchema, query: apiUsageRangeQuerySchema },
  responses: withErrors({ 200: { json: apiUsageSummarySchema } }, [400, 401, 403, 404, 500]),
});

export const apiUsageQuotaUpdateContract = defineContract({
  operationId: "apiUsageQuotaUpdate",
  tags: ["apiUsage"],
  method: "put",
  path: "/api-keys/:id/quota",
  security: adminSecurity,
  requiredFeatures: ["api_keys"],
  clientTargets: ["typescript"],
  request: { params: apiUsageApiKeyParamsSchema, body: apiUsageQuotaBodySchema, contentType: "application/json" },
  responses: withErrors({ 200: { json: apiUsageQuotaSchema } }, [400, 401, 403, 404, 500]),
});

export const apiUsageAlertsContract = defineContract({
  operationId: "apiUsageAlerts",
  tags: ["apiUsage"],
  method: "get",
  path: "/alerts",
  security: adminSecurity,
  requiredFeatures: ["api_keys"],
  clientTargets: ["typescript"],
  request: { query: apiUsageAlertQuerySchema },
  responses: withErrors({ 200: { json: apiUsageAlertListSchema } }, [400, 401, 403, 500]),
});

export const apiUsageAlertAcknowledgeContract = defineContract({
  operationId: "apiUsageAlertAcknowledge",
  tags: ["apiUsage"],
  method: "post",
  path: "/alerts/:id/acknowledge",
  security: adminSecurity,
  requiredFeatures: ["api_keys"],
  clientTargets: ["typescript"],
  request: { params: apiUsageAlertParamsSchema },
  responses: withErrors({ 200: { json: apiUsageAlertSchema } }, [401, 403, 404, 500]),
});

export const apiUsageContractManifest = defineContractRouter({
  prefix: "/api-usage",
  routes: [
    apiUsageSummaryContract,
    apiUsageSeriesContract,
    apiUsageApiKeyDetailsContract,
    apiUsageQuotaUpdateContract,
    apiUsageAlertsContract,
    apiUsageAlertAcknowledgeContract,
  ],
});
