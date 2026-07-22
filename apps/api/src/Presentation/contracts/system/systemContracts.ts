import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { maintenanceScheduleBodySchema, maintenanceStartBodySchema } from "../../schemas/maintenanceSchemas";
import {
  healthFullResultSchema,
  healthLiveResultSchema,
  healthReadyResultSchema,
  maintenanceScheduleCancelledResultSchema,
  maintenanceScheduledResultSchema,
  maintenanceStateResultSchema,
  maintenanceStoppedResultSchema,
} from "./systemResponses";

// ---- health ----

/**
 * `GET /` on the health router — the super_admin diagnostic endpoint. NOT part of
 * `healthContractManifest` and must never be added to `buildOpenApiDocument.ts`'s `MANIFESTS`:
 * `app.ts` registers a public, unauthenticated `app.get("/health", ...)` alias BEFORE
 * `app.route("/health", routers.health)`, which shadows this route at the real `GET /api/health`
 * path — Hono matches the first registration that wins, so this contract is unreachable in the
 * live app. Documenting it in OpenAPI/SDKs would describe a super_admin-bearer-gated `GET /health`
 * that does not reflect what callers actually receive. It stays contract-shaped (validated via
 * `respond()`) and mounted directly in `healthRoutes.ts` for internal consistency/tests, but is
 * intentionally exported standalone, not folded into the exported manifest.
 */
export const healthFullContract = defineContract({
  operationId: "healthFull",
  tags: ["system"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: healthFullResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const healthLiveContract = defineContract({
  operationId: "healthLive",
  tags: ["system"],
  method: "get",
  path: "/live",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: healthLiveResultSchema },
  },
});

export const healthReadyContract = defineContract({
  operationId: "healthReady",
  tags: ["system"],
  method: "get",
  path: "/ready",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: healthReadyResultSchema },
    503: { json: healthReadyResultSchema },
  },
});

/**
 * Deliberately excludes `healthFullContract` — see its doc comment above. Only this manifest
 * (not `healthFullContract`) may ever be appended to `buildOpenApiDocument.ts`'s `MANIFESTS`.
 */
export const healthContractManifest = defineContractRouter({
  prefix: "/health",
  routes: [healthLiveContract, healthReadyContract],
});

// ---- maintenance ----

export const maintenanceStatusContract = defineContract({
  operationId: "maintenanceStatus",
  tags: ["system"],
  method: "get",
  path: "/status",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: maintenanceStateResultSchema },
  },
});

export const maintenanceStartContract = defineContract({
  operationId: "maintenanceStart",
  tags: ["system"],
  method: "post",
  path: "/start",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: maintenanceStartBodySchema },
  responses: {
    201: { json: maintenanceStateResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const maintenanceStopContract = defineContract({
  operationId: "maintenanceStop",
  tags: ["system"],
  method: "post",
  path: "/stop",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: maintenanceStoppedResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/**
 * Announces a future maintenance window (banner only — does not auto-start; a super_admin still
 * calls `maintenanceStartContract` manually when the window arrives). Registered before
 * `maintenanceStartContract`'s sibling `/start` path is unambiguous since both are literal
 * segments, not param routes.
 */
export const maintenanceScheduleContract = defineContract({
  operationId: "maintenanceSchedule",
  tags: ["system"],
  method: "post",
  path: "/schedule",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: maintenanceScheduleBodySchema },
  responses: {
    201: { json: maintenanceScheduledResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const maintenanceCancelScheduleContract = defineContract({
  operationId: "maintenanceCancelSchedule",
  tags: ["system"],
  method: "post",
  path: "/schedule/cancel",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: maintenanceScheduleCancelledResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const maintenanceContractManifest = defineContractRouter({
  prefix: "/maintenance",
  routes: [
    maintenanceStatusContract,
    maintenanceStartContract,
    maintenanceStopContract,
    maintenanceScheduleContract,
    maintenanceCancelScheduleContract,
  ],
});
