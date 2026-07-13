import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  activateLicenseSchema, extendLicenseSchema, issueLicenseSchema, licenseIdParamSchema,
  licenseListQuerySchema, revokeLicenseSchema, sendLicenseSchema,
} from "../../schemas/licenseSchemas";
import { licenseActionResultSchema, licenseListResultSchema, licenseSchema } from "./licenseAdminResponses";

/** All admin license routes are `super_admin`-only — mirrors the legacy router's `r.use("*", authorize("super_admin"))`. */
const licenseAdminSecurity = { type: "bearer" as const, roles: ["super_admin" as const] };

export const licenseAdminListContract = defineContract({
  operationId: "licenseAdminList",
  tags: ["license-admin"],
  method: "get",
  path: "/",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: licenseListQuerySchema },
  responses: {
    200: { json: licenseListResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const licenseAdminIssueContract = defineContract({
  operationId: "licenseAdminIssue",
  tags: ["license-admin"],
  method: "post",
  path: "/",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: issueLicenseSchema, contentType: "application/json" },
  responses: {
    201: { json: licenseActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Registered before `licenseAdminGetContract` — its `path: "/:id"` param uses
 * `z.coerce.number().int().positive()`, so the literal `"activate"` segment would 400 if the
 * param route matched first (same precedent as `billingAnalyticsContract`).
 */
export const licenseAdminActivateContract = defineContract({
  operationId: "licenseAdminActivate",
  tags: ["license-admin"],
  method: "post",
  path: "/activate",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: activateLicenseSchema, contentType: "application/json" },
  responses: {
    200: { json: licenseActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const licenseAdminGetContract = defineContract({
  operationId: "licenseAdminGet",
  tags: ["license-admin"],
  method: "get",
  path: "/:id",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: licenseIdParamSchema },
  responses: {
    200: { json: licenseSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const licenseAdminSendContract = defineContract({
  operationId: "licenseAdminSend",
  tags: ["license-admin"],
  method: "post",
  path: "/:id/send",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: licenseIdParamSchema, body: sendLicenseSchema, contentType: "application/json" },
  responses: {
    200: { json: licenseActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const licenseAdminRevokeContract = defineContract({
  operationId: "licenseAdminRevoke",
  tags: ["license-admin"],
  method: "post",
  path: "/:id/revoke",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: licenseIdParamSchema, body: revokeLicenseSchema, contentType: "application/json" },
  responses: {
    200: { json: licenseActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const licenseAdminDeactivateContract = defineContract({
  operationId: "licenseAdminDeactivate",
  tags: ["license-admin"],
  method: "post",
  path: "/:id/deactivate",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: licenseIdParamSchema },
  responses: {
    200: { json: licenseActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const licenseAdminReactivateContract = defineContract({
  operationId: "licenseAdminReactivate",
  tags: ["license-admin"],
  method: "post",
  path: "/:id/reactivate",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: licenseIdParamSchema },
  responses: {
    200: { json: licenseActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const licenseAdminExtendContract = defineContract({
  operationId: "licenseAdminExtend",
  tags: ["license-admin"],
  method: "post",
  path: "/:id/extend",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: licenseIdParamSchema, body: extendLicenseSchema, contentType: "application/json" },
  responses: {
    200: { json: licenseActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const licenseAdminUpgradeContract = defineContract({
  operationId: "licenseAdminUpgrade",
  tags: ["license-admin"],
  method: "post",
  path: "/:id/upgrade",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: licenseIdParamSchema, body: issueLicenseSchema, contentType: "application/json" },
  responses: {
    201: { json: licenseActionResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const licenseAdminDeleteContract = defineContract({
  operationId: "licenseAdminDelete",
  tags: ["license-admin"],
  method: "delete",
  path: "/:id",
  security: licenseAdminSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: licenseIdParamSchema },
  responses: {
    204: { empty: true },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * `POST /expire-due` (CRON_SECRET-bearer, `timingSafeEqual`-checked) stays directly registered
 * in `adminLicenseRoutes.ts` outside this manifest — `ContractSecurity` has no "cron secret bearer"
 * variant (same precedent as `oauthToken`'s Basic-or-body-secret and `system`'s CRON-secured flush routes).
 */
export const licenseAdminContractManifest = defineContractRouter({
  prefix: "/admin/licenses",
  routes: [
    licenseAdminListContract,
    licenseAdminIssueContract,
    licenseAdminActivateContract,
    licenseAdminGetContract,
    licenseAdminSendContract,
    licenseAdminRevokeContract,
    licenseAdminDeactivateContract,
    licenseAdminReactivateContract,
    licenseAdminExtendContract,
    licenseAdminUpgradeContract,
    licenseAdminDeleteContract,
  ],
});
