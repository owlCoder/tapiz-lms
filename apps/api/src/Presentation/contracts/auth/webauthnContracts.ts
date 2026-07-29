import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema, successEnvelopeSchema } from "../envelopes";
import {
  webauthnLoginFinishSchema,
  webauthnRegisterFinishSchema,
  webauthnCredentialIdParamSchema,
} from "../../schemas/auth/webauthnSchemas";
import { loginResultSchema } from "./authResponses";
import {
  webauthnCredentialListSchema, webauthnCredentialSchema, webauthnOptionsSchema,
} from "./webauthnResponses";

/**
 * Passkeys / WebAuthn (#155).
 *
 * Enrollment is authenticated — you register a passkey onto an account you are already signed in
 * to. Sign-in is not, for the obvious reason. All four roles may enroll: a passkey is an account
 * credential, not a role capability.
 */
const enrolledSecurity = {
  type: "bearer" as const,
  roles: ["student" as const, "assistant" as const, "faculty_manager" as const, "super_admin" as const],
};

export const webauthnListCredentialsContract = defineContract({
  operationId: "webauthnListCredentials",
  tags: ["auth"],
  method: "get",
  path: "/webauthn/credentials",
  security: enrolledSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: webauthnCredentialListSchema },
    401: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const webauthnRegisterBeginContract = defineContract({
  operationId: "webauthnRegisterBegin",
  tags: ["auth"],
  method: "post",
  path: "/webauthn/register/begin",
  security: enrolledSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: z.object({}), contentType: "application/json" },
  responses: {
    200: { json: webauthnOptionsSchema },
    401: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const webauthnRegisterFinishContract = defineContract({
  operationId: "webauthnRegisterFinish",
  tags: ["auth"],
  method: "post",
  path: "/webauthn/register/finish",
  security: enrolledSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: webauthnRegisterFinishSchema, contentType: "application/json" },
  responses: {
    201: { json: webauthnCredentialSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const webauthnLoginBeginContract = defineContract({
  operationId: "webauthnLoginBegin",
  tags: ["auth"],
  method: "post",
  path: "/webauthn/login/begin",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: z.object({}), contentType: "application/json" },
  responses: {
    200: { json: webauthnOptionsSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const webauthnLoginFinishContract = defineContract({
  operationId: "webauthnLoginFinish",
  tags: ["auth"],
  method: "post",
  path: "/webauthn/login/finish",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: webauthnLoginFinishSchema, contentType: "application/json" },
  responses: {
    200: { json: loginResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const webauthnDeleteCredentialContract = defineContract({
  operationId: "webauthnDeleteCredential",
  tags: ["auth"],
  method: "delete",
  path: "/webauthn/credentials/:id",
  security: enrolledSecurity,
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: webauthnCredentialIdParamSchema },
  responses: {
    200: { json: successEnvelopeSchema() },
    401: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const webauthnContractManifest = defineContractRouter({
  prefix: "/auth",
  routes: [
    // Ordered before the `:id` delete so Hono cannot match "credentials" as an id — the same
    // ordering hazard documented for document templates.
    webauthnListCredentialsContract,
    webauthnRegisterBeginContract,
    webauthnRegisterFinishContract,
    webauthnLoginBeginContract,
    webauthnLoginFinishContract,
    webauthnDeleteCredentialContract,
  ],
});
