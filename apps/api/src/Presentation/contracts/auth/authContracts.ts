import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema, successEnvelopeSchema } from "../envelopes";
import {
  changePasswordSchema,
  confirmPasswordResetSchema,
  deactivateSchema,
  loginSchema,
  refreshSessionSchema,
  registerStudentSchema,
  requestPasswordResetSchema,
  resetStudentPasswordSchema,
  toggle2faSchema,
  updateAssistantEmailPreferencesSchema,
  updateStudentEmailPreferencesSchema,
  updateAssistantProfileSchema,
  updateStudentProfileSchema,
  verify2faSchema,
} from "../../schemas/auth/authSchemas";
import { entityIdParamSchema } from "../../schemas/institutionSchemas";
import { adminProfileSchema, assistantEmailPreferencesSchema, assistantProfileSchema, loginResultSchema, studentEmailPreferencesSchema, studentProfileSchema, twoFAStatusSchema } from "./authResponses";

export const registerContract = defineContract({
  operationId: "authRegister",
  tags: ["auth"],
  method: "post",
  path: "/register",
  security: { type: "optionalBearer" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: registerStudentSchema, contentType: "application/json" },
  responses: {
    201: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    409: { json: errorEnvelopeSchema },
  },
});

export const loginContract = defineContract({
  operationId: "authLogin",
  tags: ["auth"],
  method: "post",
  path: "/login",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: loginSchema, contentType: "application/json" },
  responses: {
    200: { json: loginResultSchema },
    401: { json: errorEnvelopeSchema },
  },
});

export const verify2faContract = defineContract({
  operationId: "authVerify2fa",
  tags: ["auth"],
  method: "post",
  path: "/verify-2fa",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: verify2faSchema, contentType: "application/json" },
  responses: {
    200: { json: loginResultSchema },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
  },
});

export const twoFAStatusContract = defineContract({
  operationId: "authTwoFAStatus",
  tags: ["auth"],
  method: "get",
  path: "/2fa-status",
  security: { type: "bearer", roles: ["student", "assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: twoFAStatusSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const toggle2faContract = defineContract({
  operationId: "authToggle2fa",
  tags: ["auth"],
  method: "post",
  path: "/toggle-2fa",
  security: { type: "bearer", roles: ["student", "assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: toggle2faSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const resetStudentPasswordContract = defineContract({
  operationId: "authResetStudentPassword",
  tags: ["auth"],
  method: "post",
  path: "/reset-student-password",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: resetStudentPasswordSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema({ temporaryPassword: z.string() }) },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const approveStudentContract = defineContract({
  operationId: "authApproveStudent",
  tags: ["auth"],
  method: "patch",
  path: "/approve-student/:id",
  security: { type: "bearer", roles: ["assistant", "faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { params: entityIdParamSchema },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const changePasswordContract = defineContract({
  operationId: "authChangePassword",
  tags: ["auth"],
  method: "post",
  path: "/change-password",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: changePasswordSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const changePasswordAssistantContract = defineContract({
  operationId: "authChangePasswordAssistant",
  tags: ["auth"],
  method: "post",
  path: "/change-password-assistant",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: changePasswordSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const getAssistantProfileContract = defineContract({
  operationId: "authGetAssistantProfile",
  tags: ["auth"],
  method: "get",
  path: "/assistant-profile",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: assistantProfileSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const updateAssistantProfileContract = defineContract({
  operationId: "authUpdateAssistantProfile",
  tags: ["auth"],
  method: "patch",
  path: "/assistant-profile",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateAssistantProfileSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const getAssistantEmailPreferencesContract = defineContract({
  operationId: "authGetAssistantEmailPreferences",
  tags: ["auth"],
  method: "get",
  path: "/assistant-email-preferences",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: {
    200: { json: assistantEmailPreferencesSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

/**
 * Student digest preference (#71). A separate pair of routes rather than a shared one because the
 * two audiences carry different preference sets — an assistant also has `sessionSummaryEmailEnabled`,
 * a student has no per-session mail at all — and the bearer role differs.
 */
export const getStudentEmailPreferencesContract = defineContract({
  operationId: "authGetStudentEmailPreferences",
  tags: ["auth"],
  method: "get",
  path: "/student-email-preferences",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: studentEmailPreferencesSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const updateStudentEmailPreferencesContract = defineContract({
  operationId: "authUpdateStudentEmailPreferences",
  tags: ["auth"],
  method: "patch",
  path: "/student-email-preferences",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateStudentEmailPreferencesSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const updateAssistantEmailPreferencesContract = defineContract({
  operationId: "authUpdateAssistantEmailPreferences",
  tags: ["auth"],
  method: "patch",
  path: "/assistant-email-preferences",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateAssistantEmailPreferencesSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const deactivateAccountContract = defineContract({
  operationId: "authDeactivateAccount",
  tags: ["auth"],
  method: "post",
  path: "/deactivate-account",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: deactivateSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const getStudentProfileContract = defineContract({
  operationId: "authGetStudentProfile",
  tags: ["auth"],
  method: "get",
  path: "/student-profile",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: studentProfileSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const updateStudentProfileContract = defineContract({
  operationId: "authUpdateStudentProfile",
  tags: ["auth"],
  method: "patch",
  path: "/student-profile",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: updateStudentProfileSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const deactivateStudentAccountContract = defineContract({
  operationId: "authDeactivateStudentAccount",
  tags: ["auth"],
  method: "post",
  path: "/deactivate-student-account",
  security: { type: "bearer", roles: ["student"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: deactivateSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const refreshContract = defineContract({
  operationId: "authRefresh",
  tags: ["auth"],
  method: "post",
  path: "/refresh",
  security: { type: "optionalBearer" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: refreshSessionSchema, contentType: "application/json" },
  responses: {
    200: { json: loginResultSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const getAdminProfileContract = defineContract({
  operationId: "authGetAdminProfile",
  tags: ["auth"],
  method: "get",
  path: "/admin-profile",
  security: { type: "bearer", roles: ["super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: {
    200: { json: adminProfileSchema },
    401: { json: errorEnvelopeSchema },
    403: { json: errorEnvelopeSchema },
  },
});

export const requestPasswordResetContract = defineContract({
  operationId: "authRequestPasswordReset",
  tags: ["auth"],
  method: "post",
  path: "/request-password-reset",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: requestPasswordResetSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
  },
});

export const confirmPasswordResetContract = defineContract({
  operationId: "authConfirmPasswordReset",
  tags: ["auth"],
  method: "post",
  path: "/confirm-password-reset",
  security: { type: "none" },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: confirmPasswordResetSchema, contentType: "application/json" },
  responses: {
    200: { json: successEnvelopeSchema() },
    400: { json: errorEnvelopeSchema },
  },
});

export const authContractManifest = defineContractRouter({
  prefix: "/auth",
  routes: [
    registerContract,
    loginContract,
    verify2faContract,
    twoFAStatusContract,
    toggle2faContract,
    resetStudentPasswordContract,
    approveStudentContract,
    changePasswordContract,
    changePasswordAssistantContract,
    getAssistantProfileContract,
    updateAssistantProfileContract,
    getAssistantEmailPreferencesContract,
    updateAssistantEmailPreferencesContract,
    getStudentEmailPreferencesContract,
    updateStudentEmailPreferencesContract,
    deactivateAccountContract,
    getStudentProfileContract,
    updateStudentProfileContract,
    deactivateStudentAccountContract,
    refreshContract,
    getAdminProfileContract,
    requestPasswordResetContract,
    confirmPasswordResetContract,
  ],
});
