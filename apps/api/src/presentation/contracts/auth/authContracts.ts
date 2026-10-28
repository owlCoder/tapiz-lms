import { z } from "zod";
import { defineContract, defineContractRouter } from "../defineContract";
import { errorEnvelopeSchema, successEnvelopeSchema, withErrors } from "../envelopes";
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
  updateAssistantSessionLockSchema,
  updateStudentEmailPreferencesSchema,
  updateAssistantProfileSchema,
  updateStudentProfileSchema,
  verify2faSchema,
} from "../../schemas/auth/authSchemas";
import { entityIdParamSchema } from "../../schemas/institution/institutionSchemas";
import { adminProfileSchema, assistantEmailPreferencesSchema, assistantProfileSchema, assistantSessionLockSchema, activeSessionSchema, loginResultSchema, studentEmailPreferencesSchema, studentProfileSchema, twoFAStatusSchema } from "./authResponses";
import { MAX_STUDENT_APPROVAL_BATCH } from "../../../Domain/services/student/IStudentApprovalService";

const sessionFamilyParamSchema = z.object({ id: z.string().uuid() });

export const registerContract = defineContract({
  operationId: "authRegister",
  tags: ["auth"],
  method: "post",
  path: "/register",
  security: { type: "optionalBearer" },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { body: registerStudentSchema, contentType: "application/json" },
  responses: withErrors({
    201: { json: successEnvelopeSchema() },
  }, [400, 409]),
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

/** Password-only unlock requires an already authenticated, unexpired access token. */
export const unlockSessionContract = defineContract({
  operationId: "authUnlockSession",
  tags: ["auth"],
  method: "post",
  path: "/unlock-session",
  security: { type: "bearer", roles: ["assistant", "faculty_manager", "super_admin"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: z.object({ password: z.string().min(1) }), contentType: "application/json" },
  responses: withErrors({ 200: { json: z.object({ ok: z.literal(true) }) } }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: loginResultSchema },
  }, [400, 401]),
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
  responses: withErrors({
    200: { json: twoFAStatusSchema },
  }, [401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema({ temporaryPassword: z.string() }) },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
});

export const approveStudentsContract = defineContract({
  operationId: "authApproveStudents",
  tags: ["auth"],
  method: "post",
  path: "/approve-students",
  security: { type: "bearer", roles: ["assistant", "faculty_manager"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {
    body: z.object({
      studentIds: z.array(z.number().int().positive()).min(1).max(MAX_STUDENT_APPROVAL_BATCH)
        .describe("Pending students of the caller's faculty to approve; nothing changes if one is out of scope."),
    }),
    contentType: "application/json",
  },
  responses: withErrors({
    200: { json: successEnvelopeSchema({ approved: z.array(z.number().int()), alreadyApproved: z.array(z.number().int()) }) },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: assistantProfileSchema },
  }, [401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: assistantEmailPreferencesSchema },
  }, [401, 403]),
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
  responses: withErrors({
    200: { json: studentEmailPreferencesSchema },
  }, [401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
});

/** Inactivity lock ("Sesija je zaključana") for teaching staff, chosen in Settings: 5 min to 8 h. */
export const getAssistantSessionLockContract = defineContract({
  operationId: "authGetAssistantSessionLock",
  tags: ["auth"],
  method: "get",
  path: "/assistant-session-lock",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: {},
  responses: withErrors({
    200: { json: assistantSessionLockSchema },
  }, [401, 403, 404]),
});

export const updateAssistantSessionLockContract = defineContract({
  operationId: "authUpdateAssistantSessionLock",
  tags: ["auth"],
  method: "patch",
  path: "/assistant-session-lock",
  security: { type: "bearer", roles: ["assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript"],
  request: { body: updateAssistantSessionLockSchema, contentType: "application/json" },
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: studentProfileSchema },
  }, [401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: successEnvelopeSchema() },
  }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: loginResultSchema },
  }, [401, 403]),
});

export const listActiveSessionsContract = defineContract({
  operationId: "authListActiveSessions",
  tags: ["auth"],
  method: "get",
  path: "/sessions",
  security: { type: "bearer", roles: ["student", "assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({ 200: { json: z.array(activeSessionSchema) } }, [401, 403]),
});

export const revokeActiveSessionContract = defineContract({
  operationId: "authRevokeActiveSession",
  tags: ["auth"],
  method: "delete",
  path: "/sessions/:id",
  security: { type: "bearer", roles: ["student", "assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: { params: sessionFamilyParamSchema },
  responses: withErrors({ 200: { json: successEnvelopeSchema() } }, [400, 401, 403]),
});

export const revokeOtherActiveSessionsContract = defineContract({
  operationId: "authRevokeOtherActiveSessions",
  tags: ["auth"],
  method: "post",
  path: "/sessions/revoke-others",
  security: { type: "bearer", roles: ["student", "assistant"] },
  requiredFeatures: [],
  clientTargets: ["typescript", "android"],
  request: {},
  responses: withErrors({ 200: { json: successEnvelopeSchema() } }, [400, 401, 403]),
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
  responses: withErrors({
    200: { json: adminProfileSchema },
  }, [401, 403]),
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
    unlockSessionContract,
    verify2faContract,
    twoFAStatusContract,
    toggle2faContract,
    resetStudentPasswordContract,
    approveStudentContract,
    approveStudentsContract,
    changePasswordContract,
    changePasswordAssistantContract,
    getAssistantProfileContract,
    updateAssistantProfileContract,
    getAssistantEmailPreferencesContract,
    updateAssistantEmailPreferencesContract,
    getAssistantSessionLockContract,
    updateAssistantSessionLockContract,
    getStudentEmailPreferencesContract,
    updateStudentEmailPreferencesContract,
    deactivateAccountContract,
    getStudentProfileContract,
    updateStudentProfileContract,
    deactivateStudentAccountContract,
    refreshContract,
    listActiveSessionsContract,
    revokeActiveSessionContract,
    revokeOtherActiveSessionsContract,
    getAdminProfileContract,
    requestPasswordResetContract,
    confirmPasswordResetContract,
  ],
});
