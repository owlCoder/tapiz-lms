import { Hono } from "hono";
import type { IAuthService } from "../../../Domain/services/auth/IAuthService";
import { TwoFactorMethod } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import type { ITwoFactorService } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import { sendError, sendSuccess } from "../../middleware/errorHandler";
import { botCheckEnabled, createBotChallenge, passesBotCheck } from "../../middleware/botCheck";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { SuccessCode } from "../../../shared/successCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  authContractManifest,
  getAdminProfileContract,
  getAssistantEmailPreferencesContract,
  getAssistantSessionLockContract,
  getStudentEmailPreferencesContract,
  getAssistantProfileContract,
  getStudentProfileContract,
  loginContract,
  unlockSessionContract,
  listActiveSessionsContract,
  refreshContract,
  twoFAStatusContract,
  verify2faContract,
} from "../../contracts/auth/authContracts";
import { assertLoginResultShape } from "../../contracts/auth/authResponses";
import { createAuthTotpRouter } from "./authTotpRoutes";
import { recordSignIn } from "./recordSignIn";
import { createLoginEventRouter } from "./loginEventRoutes";
import type { ILoginAnomalyService } from "../../../Domain/services/auth/login/ILoginAnomalyService";
import type { IStudentApprovalService } from "../../../Domain/services/student/IStudentApprovalService";
import type { JwtPayload } from "../../../Domain/types";
import { setTokenResponseNoStore } from "./tokenResponseHeaders";
import { isSessionRefreshRole } from "../../../Domain/types";
import { clientName } from "./clientName";
import { clearSessionCookie, hasTrustedOrigin, moveRefreshTokenToCookie, readSessionCookie, wantsCookieSession } from "./sessionCookie";

export function createAuthRouter(
  authService: IAuthService,
  twoFactorService?: ITwoFactorService,
  loginAnomalyService?: ILoginAnomalyService,
  studentApprovalService?: IStudentApprovalService,
): Hono {
  const r = new Hono();
  const svc = authService;

  mountContractRouter(r, authContractManifest, {
    authRegister: async (c, { body }) => {
      const user = c.get("user");
      const role = user?.role;
      const isPrivileged = role === "assistant" || role === "faculty_manager" || role === "super_admin";

      // Assistants and faculty managers create students on behalf of their faculty:
      // inherit binding from JWT and auto-approve/activate so the student can log in
      // immediately without a manual approval step.
      // Signed-in staff add students from their own panel; only the public form is checked.
      if (!isPrivileged && !(await passesBotCheck(c))) return sendError(c, structuredError(MessageCode.BOT_CHECK_FAILED), 400);

      let universityId: number | null = body.universityId ?? null;
      let facultyId: number | null = body.facultyId ?? null;
      let isApproved: boolean | undefined;
      let isActive: boolean | undefined;

      if (role === "assistant" || role === "faculty_manager") {
        if (!user.facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 403);
        universityId = user.universityId ?? null;
        facultyId = user.facultyId;
        isApproved = true;
        isActive = true;
      }

      const result = await svc.registerStudent({
        studyProgramId: body.studyProgramId,
        smer: body.smer,
        indexNumber: parseInt(String(body.indexNumber)),
        enrollmentYear: parseInt(String(body.enrollmentYear)),
        lastName: body.lastName,
        firstName: body.firstName,
        email: body.email,
        password: body.password,
        grupa: body.grupa ?? null,
        universityId,
        facultyId,
        allowDuplicateIndex: isPrivileged ? body.allowDuplicateIndex : false,
        isApproved,
        isActive,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.REGISTRATION_SUCCESSFUL, { status: 201 });
    },

    authLogin: async (c, { body }) => {
      if (!(await passesBotCheck(c))) return sendError(c, structuredError(MessageCode.BOT_CHECK_FAILED), 400);
      if (wantsCookieSession(c) && !hasTrustedOrigin(c)) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await svc.login(body.email, body.password, clientName(c), wantsCookieSession(c));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      // A 2FA challenge is not a sign-in yet — it carries no token, so `recordSignIn` ignores it
      // and the completed sign-in is recorded by `authVerify2fa` below.
      await recordSignIn(c, loginAnomalyService, result.value, "password");
      setTokenResponseNoStore(c);
      return respond(c, loginContract, 200, moveRefreshTokenToCookie(c, assertLoginResultShape(result.value)));
    },

    authUnlockSession: async (c, { body }) => {
      const user = c.get("user");
      const result = await svc.verifySessionPassword(user.sub, user.role, body.password);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      c.header("Cache-Control", "no-store");
      return respond(c, unlockSessionContract, 200, { ok: true });
    },

    authVerify2fa: async (c, { body }) => {
      if (wantsCookieSession(c) && !hasTrustedOrigin(c)) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await svc.verify2FA(body.email, body.code, body.challengeToken, clientName(c), wantsCookieSession(c));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      await recordSignIn(c, loginAnomalyService, result.value, "two_factor");
      setTokenResponseNoStore(c);
      return respond(c, verify2faContract, 200, moveRefreshTokenToCookie(c, assertLoginResultShape(result.value)));
    },

    authTwoFAStatus: async (c) => {
      const user = c.get("user");
      if (user.role !== "assistant" && user.role !== "student") return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
      const result = await svc.get2FAStatus(user.sub, user.role);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, twoFAStatusContract, 200, result.value);
    },

    authToggle2fa: async (c, { body }) => {
      const { enabled, method } = body;
      const user = c.get("user");
      if (user.role !== "assistant" && user.role !== "student") return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
      const result = await svc.toggle2FA(user.sub, user.role, enabled, method as TwoFactorMethod | undefined);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, enabled ? SuccessCode.TWO_FA_ENABLED : SuccessCode.TWO_FA_DISABLED);
    },

    authResetStudentPassword: async (c, { body }) => {
      const { studentId } = body;
      const facultyId = c.get("user").facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const result = await svc.resetStudentPassword(Number(studentId), facultyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.STUDENT_PASSWORD_RESET, { extra: { temporaryPassword: result.value.temporaryPassword } });
    },

    authApproveStudent: async (c, { params }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      if (!studentApprovalService) return sendError(c, structuredError(MessageCode.INTERNAL_ERROR), 500);
      const result = await studentApprovalService.approve(approvalActor(user, user.facultyId), [params.id]);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      // The single endpoint keeps its original contract: approving twice is a 409.
      if (result.value.alreadyApproved.length > 0) return sendError(c, structuredError(MessageCode.ACCOUNT_ALREADY_APPROVED), 409);
      return sendSuccess(c, SuccessCode.STUDENT_APPROVED);
    },

    authApproveStudents: async (c, { body }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      if (!studentApprovalService) return sendError(c, structuredError(MessageCode.INTERNAL_ERROR), 500);
      const result = await studentApprovalService.approve(approvalActor(user, user.facultyId), body.studentIds);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.STUDENT_APPROVED, { extra: result.value });
    },

    authChangePassword: async (c, { body }) => {
      const result = await svc.changeStudentPassword(c.get("user").sub, body, c.get("user").sessionFamilyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.PASSWORD_CHANGED);
    },

    authChangePasswordAssistant: async (c, { body }) => {
      const result = await svc.changeAssistantPassword(c.get("user").sub, body, c.get("user").sessionFamilyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.PASSWORD_CHANGED);
    },

    authGetAssistantProfile: async (c) => {
      const result = await svc.getAssistantProfile(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getAssistantProfileContract, 200, result.value);
    },

    authUpdateAssistantProfile: async (c, { body }) => {
      const result = await svc.updateAssistantProfile(c.get("user").sub, { firstName: body.firstName, lastName: body.lastName, email: body.email, universityId: body.universityId, facultyId: body.facultyId });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.PROFILE_UPDATED);
    },

    authGetAssistantEmailPreferences: async (c) => {
      const result = await svc.getAssistantEmailPreferences(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getAssistantEmailPreferencesContract, 200, result.value);
    },

    authUpdateAssistantEmailPreferences: async (c, { body }) => {
      const result = await svc.updateAssistantEmailPreferences(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.PROFILE_UPDATED);
    },

    authGetAssistantSessionLock: async (c) => {
      const result = await svc.getAssistantSessionLock(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getAssistantSessionLockContract, 200, result.value);
    },

    authUpdateAssistantSessionLock: async (c, { body }) => {
      const result = await svc.updateAssistantSessionLock(c.get("user").sub, body.idleLockMinutes);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.PROFILE_UPDATED);
    },

    authGetStudentEmailPreferences: async (c) => {
      const result = await svc.getStudentEmailPreferences(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getStudentEmailPreferencesContract, 200, result.value);
    },

    authUpdateStudentEmailPreferences: async (c, { body }) => {
      const result = await svc.updateStudentEmailPreferences(c.get("user").sub, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.PROFILE_UPDATED);
    },

    authDeactivateAccount: async (c, { body }) => {
      const result = await svc.deactivateAssistant(c.get("user").sub, body.password);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.ACCOUNT_DEACTIVATED);
    },

    authGetStudentProfile: async (c) => {
      const result = await svc.getStudentProfile(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getStudentProfileContract, 200, result.value);
    },

    authUpdateStudentProfile: async (c, { body }) => {
      const result = await svc.updateStudentProfile(c.get("user").sub, { firstName: body.firstName, lastName: body.lastName, grupa: body.grupa ?? null, universityId: body.universityId, facultyId: body.facultyId });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.PROFILE_UPDATED);
    },

    authDeactivateStudentAccount: async (c, { body }) => {
      const result = await svc.deactivateStudent(c.get("user").sub, body.password);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.ACCOUNT_DEACTIVATED);
    },

    authRefresh: async (c, { body }) => {
      if (wantsCookieSession(c)) {
        if (!hasTrustedOrigin(c)) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
        // A token in the body moves a session the web app still held in storage into the cookie.
        const presented = body.refreshToken ?? readSessionCookie(c);
        if (!presented) return sendError(c, structuredError(MessageCode.REFRESH_TOKEN_REQUIRED), 401);
        const result = await svc.refreshSession(presented, clientName(c), true);
        if (!result.ok) {
          if (result.statusCode === 401) clearSessionCookie(c);
          return sendError(c, result.error, result.statusCode);
        }
        setTokenResponseNoStore(c);
        return respond(c, refreshContract, 200, moveRefreshTokenToCookie(c, assertLoginResultShape(result.value)));
      }
      if (body.refreshToken) {
        const result = await svc.refreshSession(body.refreshToken, clientName(c));
        if (!result.ok) return sendError(c, result.error, result.statusCode);
        setTokenResponseNoStore(c);
        return respond(c, refreshContract, 200, assertLoginResultShape(result.value));
      }
      const user = c.get("user");
      if (!user || user.web) return sendError(c, structuredError(MessageCode.REFRESH_TOKEN_REQUIRED), 401);
      if (user.role !== "assistant" && user.role !== "student") return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
      const result = await svc.refreshToken(user.sub, user.role, user.sessionFamilyId, clientName(c));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      setTokenResponseNoStore(c);
      return respond(c, refreshContract, 200, assertLoginResultShape(result.value));
    },

    authListActiveSessions: async (c) => {
      const user = c.get("user");
      if (!isSessionRefreshRole(user.role)) return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
      const result = await svc.listActiveSessions(user.sub, user.role, user.sessionFamilyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listActiveSessionsContract, 200, result.value);
    },

    authRevokeActiveSession: async (c, { params }) => {
      const user = c.get("user");
      if (!isSessionRefreshRole(user.role)) return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
      const result = await svc.revokeSession(user.sub, user.role, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.SESSION_REVOKED);
    },

    authRevokeOtherActiveSessions: async (c) => {
      const user = c.get("user");
      if (!isSessionRefreshRole(user.role)) return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
      if (!user.sessionFamilyId) return sendError(c, structuredError(MessageCode.INVALID_REQUEST), 400);
      const result = await svc.revokeOtherSessions(user.sub, user.role, user.sessionFamilyId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.SESSION_REVOKED);
    },

    authGetAdminProfile: async (c) => {
      const result = await svc.getAdminProfile(c.get("user").sub, "super_admin");
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getAdminProfileContract, 200, result.value);
    },

    authRequestPasswordReset: async (c, { body }) => {
      if (!(await passesBotCheck(c))) return sendError(c, structuredError(MessageCode.BOT_CHECK_FAILED), 400);
      await svc.requestPasswordReset(body.email);
      return sendSuccess(c, SuccessCode.PASSWORD_RESET_LINK_SENT);
    },

    authConfirmPasswordReset: async (c, { body }) => {
      const result = await svc.confirmPasswordReset(body.token, body.newPassword);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return sendSuccess(c, SuccessCode.PASSWORD_RESET_SUCCESSFUL);
    },
  });

  // Sign-out of a cookie session. Needs no access token: an expired one must not keep it alive.
  r.post("/logout", async (c) => {
    if (!wantsCookieSession(c) || !hasTrustedOrigin(c)) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
    const token = readSessionCookie(c);
    if (token) await svc.endSession(token);
    clearSessionCookie(c);
    return c.body(null, 204);
  });

  // The challenge the web app solves before it signs in, registers or asks for a new password.
  r.get("/bot-challenge", async (c) => {
    c.header("Cache-Control", "no-store");
    if (!botCheckEnabled()) return c.json({ enabled: false });
    return c.json({ enabled: true, challenge: await createBotChallenge() });
  });

  // Mount TOTP + QR sub-router
  r.route("/", createAuthTotpRouter(svc, twoFactorService));
  if (loginAnomalyService) r.route("/", createLoginEventRouter(loginAnomalyService));

  return r;
}

/** Contract security already limits approvals to teaching staff and administrators. */
function approvalActor(user: JwtPayload, facultyId: number) {
  return { id: user.sub, role: user.role as "assistant" | "faculty_manager" | "super_admin", facultyId };
}
