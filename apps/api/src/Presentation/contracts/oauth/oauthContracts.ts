import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { oauthAuthorizeBodySchema, oauthConnectionIdParamSchema } from "../../schemas/oauth/oauthSchemas";
import {
  oauthAuthorizeResultSchema,
  oauthConnectionListSchema,
  oauthErrorSchema,
  oauthOkResultSchema,
  oauthTokenResultSchema,
  oauthUserInfoResultSchema,
} from "./oauthResponses";

/**
 * Called by the LMS UI consent screen (Bearer session) — the UI owns the browser redirect
 * back to `redirect_uri?code=...&state=...`. Any authenticated role may consent (the request
 * is gated on the user's own account being active, checked inside the handler, not by role).
 */
export const oauthAuthorizeContract = defineContract({
  operationId: "oauthAuthorize",
  tags: ["oauth"],
  method: "post",
  path: "/authorize",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: oauthAuthorizeBodySchema, contentType: "application/json" },
  responses: {
    200: { json: oauthAuthorizeResultSchema },
    400: { json: oauthErrorSchema },
    401: { json: oauthErrorSchema },
  },
});

/**
 * Server-to-server (Boards backend / Auth.js, RFC 6749 §3.2). `security: { type: "none" }`
 * because client authentication here is NOT the app's bearer-JWT scheme — it's RFC 6749 §2.3.1
 * client auth, optionally via HTTP Basic OR a `client_secret` body field, checked by hand inside
 * the handler (`mountContractRouter`'s `ContractSecurity` has no "Basic-OR-body-field" variant,
 * and `{ type: "basic" }` would hard-reject the equally valid body-secret form). The request body
 * is also intentionally left undeclared here (no `request.body`/`contentType`): the legacy handler
 * branches on the live `Content-Type` header to parse either JSON or form-urlencoded, which the
 * contract's per-route static `contentType` cannot express — parsing stays manual in the handler,
 * exactly as before. Response/error shapes are still contract-validated and OpenAPI-documented.
 */
export const oauthTokenContract = defineContract({
  operationId: "oauthToken",
  tags: ["oauth"],
  method: "post",
  path: "/token",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: oauthTokenResultSchema },
    400: { json: oauthErrorSchema },
    401: { json: oauthErrorSchema },
  },
});

/**
 * Server-to-server (Boards backend) token introspection. `security: { type: "none" }` because
 * the Bearer token here is the short-lived OAuth access token minted by `issueAccessToken()`
 * (verified via `verifyAccessToken()`), not an LMS session JWT — the app's `authenticate`
 * middleware does not apply. Verification stays manual in the handler, exactly as before.
 */
export const oauthUserinfoContract = defineContract({
  operationId: "oauthUserinfo",
  tags: ["oauth"],
  method: "get",
  path: "/userinfo",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: oauthUserInfoResultSchema },
    401: { json: oauthErrorSchema },
  },
});

/** End-user-facing "connected apps" list (Settings UI) — the current user's own grants only. */
export const oauthConnectionListContract = defineContract({
  operationId: "oauthConnectionList",
  tags: ["oauth"],
  method: "get",
  path: "/connections",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: oauthConnectionListSchema },
    401: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

/** Revokes one of the current user's own grants — scoped by ownership inside the handler, not just the id. */
export const oauthConnectionRevokeContract = defineContract({
  operationId: "oauthConnectionRevoke",
  tags: ["oauth"],
  method: "delete",
  path: "/connections/:id",
  security: { type: "bearer", roles: ["student", "assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: oauthConnectionIdParamSchema },
  responses: {
    200: { json: oauthOkResultSchema },
    401: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const oauthContractManifest = defineContractRouter({
  prefix: "/oauth",
  routes: [
    oauthAuthorizeContract,
    oauthTokenContract,
    oauthUserinfoContract,
    oauthConnectionListContract,
    oauthConnectionRevokeContract,
  ],
});
