import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import { generateSessionSchema, invalidateSessionSchema, sessionIdParamSchema, subjectIdQuerySchema } from "../../schemas/sessionSchemas";
import {
  messageResultSchema,
  qrSessionListSchema,
  qrSessionSchema,
  sessionListSchema,
  studentSessionListSchema,
} from "./sessionResponses";

// ── Assistant routes ──────────────────────────────────────────────────────────

export const rotateSessionContract = defineContract({
  operationId: "sessionRotate",
  tags: ["session"],
  method: "post",
  path: "/rotate/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: sessionIdParamSchema },
  responses: {
    200: { json: qrSessionSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const generateSessionContract = defineContract({
  operationId: "sessionGenerate",
  tags: ["session"],
  method: "post",
  path: "/generate",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  // Android-excluded: subjectId/sessionNumber are `z.union([number, numeric-string])` (legacy
  // body-shape compat), which openapi-generator turns into empty placeholder classes that always
  // serialize to `{}` on Kotlin — unusable until that schema/codegen gap has a real fix. Android
  // keeps calling this through the hand-written AssistantApi (see AssistantAttendanceRepository.kt).
  clientTargets: ["typescript"],
  request: { body: generateSessionSchema, contentType: "application/json" },
  responses: {
    200: { json: qrSessionSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const activeSessionsContract = defineContract({
  operationId: "sessionActive",
  tags: ["session"],
  method: "get",
  path: "/active",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: subjectIdQuerySchema },
  responses: {
    200: { json: qrSessionListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const sessionListContract = defineContract({
  operationId: "sessionList",
  tags: ["session"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: subjectIdQuerySchema },
  responses: {
    200: { json: sessionListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deleteSessionContract = defineContract({
  operationId: "sessionDelete",
  tags: ["session"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: sessionIdParamSchema },
  responses: {
    200: { json: messageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const invalidateSessionContract = defineContract({
  operationId: "sessionInvalidate",
  tags: ["session"],
  method: "post",
  path: "/invalidate",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  // Android-excluded: sessionId is `z.union([number, numeric-string])` (legacy body-shape
  // compat), same empty-placeholder-class codegen gap as sessionGenerate above. Android keeps
  // calling this through the hand-written AssistantApi.
  clientTargets: ["typescript"],
  request: { body: invalidateSessionSchema, contentType: "application/json" },
  responses: {
    200: { json: messageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Student routes ────────────────────────────────────────────────────────────

export const studentSessionsContract = defineContract({
  operationId: "sessionStudent",
  tags: ["session"],
  method: "get",
  path: "/student",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { query: subjectIdQuerySchema },
  responses: {
    200: { json: studentSessionListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const sessionContractManifest = defineContractRouter({
  prefix: "/sessions",
  routes: [
    rotateSessionContract,
    generateSessionContract,
    activeSessionsContract,
    studentSessionsContract,
    sessionListContract,
    deleteSessionContract,
    invalidateSessionContract,
  ],
});
