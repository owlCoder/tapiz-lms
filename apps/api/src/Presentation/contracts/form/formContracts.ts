import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema } from "../envelopes";
import {
  createFormSchema,
  formIdParamSchema,
  formShareAssistantParamSchema,
  formSubjectParamSchema,
  responseIdParamSchema,
  shareFormSchema,
  submitResponseSchema,
  tokenParamSchema,
  updateFormSchema,
  updateResponseSchema,
} from "../../schemas/formSchemas";
import {
  createFormResultSchema,
  formDetailOrNullSchema,
  formDetailSchema,
  formMessageResultSchema,
  formResponsesDataOrNullSchema,
  formResponseStatsOrNullSchema,
  formShareListSchema,
  formSummaryListSchema,
  publicFormResultsSchema,
  studentFormDetailSchema,
  studentFormResponseOrNullSchema,
  studentFormSummaryListSchema,
  submitAuthResultSchema,
} from "./formResponses";

// ── Public routes (no auth) ───────────────────────────────────────────────────

export const getPublicFormContract = defineContract({
  operationId: "formGetPublic",
  tags: ["forms"],
  method: "get",
  path: "/public/:token",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: tokenParamSchema },
  responses: {
    200: { json: formDetailOrNullSchema },
    400: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const getPublicFormResultsContract = defineContract({
  operationId: "formGetPublicResults",
  tags: ["forms"],
  method: "get",
  path: "/public/:token/results",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: tokenParamSchema },
  responses: {
    200: { json: publicFormResultsSchema },
    400: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const submitPublicFormContract = defineContract({
  operationId: "formSubmitPublic",
  tags: ["forms"],
  method: "post",
  path: "/public/:token/submit",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: submitResponseSchema, contentType: "application/json", params: tokenParamSchema },
  responses: {
    201: { json: formMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    404: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Student routes (subject-linked forms) ────────────────────────────────────

export const listOpenFormsForSubjectContract = defineContract({
  operationId: "formListOpenForSubject",
  tags: ["forms"],
  method: "get",
  path: "/subject/:subjectId/open",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: formSubjectParamSchema },
  responses: {
    200: { json: studentFormSummaryListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const getStudentFormViewContract = defineContract({
  operationId: "formGetStudentView",
  tags: ["forms"],
  method: "get",
  path: "/:id/student-view",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  // Student-only and not migrated to the generated client. Android already calls this via the
  // hand-written TapizApi.studentFormView(); the assistant forms domain (this PR's scope) is on
  // the SDK, the student fill-flow stays on TapizApi. (The old options-union codegen blocker is
  // gone — options are now `string[]` — but migrating the student routes is out of scope here.)
  clientTargets: ["typescript"],
  request: { params: formIdParamSchema },
  responses: {
    200: { json: studentFormDetailSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const getMyFormResponseContract = defineContract({
  operationId: "formGetMyResponse",
  tags: ["forms"],
  method: "get",
  path: "/:id/my-response",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  // Android-excluded (codegen limitation, not a behavior change): `answersSchema` is
  // `z.record(z.string(), z.union([z.string(), z.array(z.string())]))` — same union-value
  // problem as `formSubmitAuth`'s request body (see below). Android still calls this route via
  // the hand-written TapizApi.myFormResponse(); wiring it to a generated client is blocked
  // until this is revisited.
  clientTargets: ["typescript"],
  request: { params: formIdParamSchema },
  responses: {
    200: { json: studentFormResponseOrNullSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const submitFormAsStudentContract = defineContract({
  operationId: "formSubmitAuth",
  tags: ["forms"],
  method: "post",
  path: "/:id/submit-auth",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  // Android-excluded (codegen limitation, not a behavior change): the request body's `answers`
  // field (`answersSchema` in formResponses.ts) is `z.record(z.string(), z.union([z.string(),
  // z.array(z.string())]))` (answers are intentionally dynamic — single vs. multi-choice
  // questions differ in shape). The Kotlin generator can't represent this union and silently
  // emits an empty placeholder class instead of failing the build, which would silently drop
  // every submitted answer at runtime. Android still calls this route via the hand-written
  // TapizApi.submitFormAuth(); wiring it to a generated client is blocked until this is
  // revisited.
  clientTargets: ["typescript"],
  request: { body: submitResponseSchema, contentType: "application/json", params: formIdParamSchema },
  responses: {
    201: { json: submitAuthResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Assistant routes (feature-gated: requires the "forms" plan feature) ──────

export const listFormsForAssistantContract = defineContract({
  operationId: "formListForAssistant",
  tags: ["forms"],
  method: "get",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: formSummaryListSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const createFormContract = defineContract({
  operationId: "formCreate",
  tags: ["forms"],
  method: "post",
  path: "/",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript", "android"],
  request: { body: createFormSchema, contentType: "application/json" },
  responses: {
    201: { json: createFormResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const getFormForAssistantContract = defineContract({
  operationId: "formGetForAssistant",
  tags: ["forms"],
  method: "get",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript", "android"],
  request: { params: formIdParamSchema },
  responses: {
    200: { json: formDetailSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const updateFormContract = defineContract({
  operationId: "formUpdate",
  tags: ["forms"],
  method: "put",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript", "android"],
  request: { body: updateFormSchema, contentType: "application/json", params: formIdParamSchema },
  responses: {
    200: { json: formMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deleteFormContract = defineContract({
  operationId: "formDelete",
  tags: ["forms"],
  method: "delete",
  path: "/:id",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript", "android"],
  request: { params: formIdParamSchema },
  responses: {
    200: { json: formMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const getFormResponsesContract = defineContract({
  operationId: "formGetResponses",
  tags: ["forms"],
  method: "get",
  path: "/:id/responses",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  // Android-excluded by design (not the options union — that's fixed). The per-response
  // `answers` map is `record<string, string | string[]>` (single- vs multi-choice answers
  // genuinely differ in shape), which the Kotlin generator can't represent. Android reads
  // raw responses via the hand-written TapizApi with a tolerant JsonElement model instead.
  clientTargets: ["typescript"],
  request: { params: formIdParamSchema },
  responses: {
    200: { json: formResponsesDataOrNullSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const getFormResponseStatsContract = defineContract({
  operationId: "formGetResponseStats",
  tags: ["forms"],
  method: "get",
  path: "/:id/response-stats",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript", "android"],
  request: { params: formIdParamSchema },
  responses: {
    200: { json: formResponseStatsOrNullSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const updateFormResponseContract = defineContract({
  operationId: "formUpdateResponse",
  tags: ["forms"],
  method: "put",
  path: "/:id/responses/:responseId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript"],
  request: { body: updateResponseSchema, contentType: "application/json", params: responseIdParamSchema },
  responses: {
    200: { json: formMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const deleteFormResponseContract = defineContract({
  operationId: "formDeleteResponse",
  tags: ["forms"],
  method: "delete",
  path: "/:id/responses/:responseId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript"],
  request: { params: responseIdParamSchema },
  responses: {
    200: { json: formMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

// ── Shares (owner only) ───────────────────────────────────────────────────────

export const listFormSharesContract = defineContract({
  operationId: "formListShares",
  tags: ["forms"],
  method: "get",
  path: "/:id/shares",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript"],
  request: { params: formIdParamSchema },
  responses: {
    200: { json: formShareListSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const shareFormContract = defineContract({
  operationId: "formShare",
  tags: ["forms"],
  method: "post",
  path: "/:id/shares",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript"],
  request: { body: shareFormSchema, contentType: "application/json", params: formIdParamSchema },
  responses: {
    201: { json: formMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const unshareFormContract = defineContract({
  operationId: "formUnshare",
  tags: ["forms"],
  method: "delete",
  path: "/:id/shares/:assistantId",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: ["forms"],
  clientTargets: ["typescript"],
  request: { params: formShareAssistantParamSchema },
  responses: {
    200: { json: formMessageResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
    500: { json: errorEnvelopeSchema },
  },
});

export const formContractManifest = defineContractRouter({
  prefix: "/forms",
  routes: [
    getPublicFormContract,
    getPublicFormResultsContract,
    submitPublicFormContract,
    listOpenFormsForSubjectContract,
    getStudentFormViewContract,
    getMyFormResponseContract,
    submitFormAsStudentContract,
    listFormsForAssistantContract,
    createFormContract,
    getFormForAssistantContract,
    updateFormContract,
    deleteFormContract,
    getFormResponsesContract,
    getFormResponseStatsContract,
    updateFormResponseContract,
    deleteFormResponseContract,
    listFormSharesContract,
    shareFormContract,
    unshareFormContract,
  ],
});
