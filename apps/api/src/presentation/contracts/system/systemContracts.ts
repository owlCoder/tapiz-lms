import { defineContract, defineContractRouter } from "../defineContract";
import { withErrors } from "../envelopes";
import {
  healthFullResultSchema,
  healthLiveResultSchema,
  healthReadyResultSchema,
  healthStatusResultSchema,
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
  responses: withErrors({
    200: { json: healthFullResultSchema },
  }, [401, 403, 500]),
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

export const healthStatusContract = defineContract({
  operationId: "healthStatus",
  tags: ["system"],
  method: "get",
  path: "/status",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: healthStatusResultSchema },
  },
});

/**
 * Deliberately excludes `healthFullContract` — see its doc comment above. Only this manifest
 * (not `healthFullContract`) may ever be appended to `buildOpenApiDocument.ts`'s `MANIFESTS`.
 */
export const healthContractManifest = defineContractRouter({
  prefix: "/health",
  routes: [healthLiveContract, healthReadyContract, healthStatusContract],
});
