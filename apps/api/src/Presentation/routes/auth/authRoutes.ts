import { Hono } from "hono";
import type { IAuthService } from "../../../Domain/services/auth/IAuthService";
import { TwoFactorMethod } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import type { ITwoFactorService } from "../../../Domain/services/auth/twofa/ITwoFactorService";
import { authenticate, authorize, optionalAuthenticate } from "../../middleware/auth";
import { sendError, sendSuccess } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { SuccessCode } from "../../../shared/successCode";
import { parseBody, parseParams } from "../../middleware/validate";
import { z } from "zod";
import {
  loginSchema, registerStudentSchema, changePasswordSchema,
  requestPasswordResetSchema, confirmPasswordResetSchema,
  updateAssistantProfileSchema, updateStudentProfileSchema, deactivateSchema, verify2faSchema,
  toggle2faSchema, resetStudentPasswordSchema,
  refreshSessionSchema,
} from "../../schemas/auth/authSchemas";
import { createAuthTotpRouter } from "./authTotpRoutes";

export function createAuthRouter(authService: IAuthService, twoFactorService?: ITwoFactorService): Hono {
  const r = new Hono();
  const svc = authService;

  r.post("/register", optionalAuthenticate, async (c) => {
    const body = await parseBody(c, registerStudentSchema);
    // The duplicate-index override is privileged: honor it only for authenticated
    // admin-type callers, never for public/self-registration. A student can request
    // the flag but it is silently ignored.
    const role = c.get("user")?.role;
    const isPrivileged = role === "assistant" || role === "faculty_manager" || role === "super_admin";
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
      universityId: body.universityId ?? null,
      facultyId: body.facultyId ?? null,
      allowDuplicateIndex: isPrivileged ? body.allowDuplicateIndex : false,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, SuccessCode.REGISTRATION_SUCCESSFUL, { status: 201 });
  });

  r.post("/login", async (c) => {
    const body = await parseBody(c, loginSchema);
    const result = await svc.login(body.email, body.password);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/verify-2fa", async (c) => {
    const body = await parseBody(c, verify2faSchema);
    const result = await svc.verify2FA(body.email, body.code);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/2fa-status", authenticate, async (c) => {
    const user = c.get("user");
    if (user.role !== "assistant" && user.role !== "student") return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
    const result = await svc.get2FAStatus(user.sub, user.role);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/toggle-2fa", authenticate, async (c) => {
    const { enabled, method } = await parseBody(c, toggle2faSchema);
    const user = c.get("user");
    if (user.role !== "assistant" && user.role !== "student") return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
    const result = await svc.toggle2FA(user.sub, user.role, enabled, method as TwoFactorMethod | undefined);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, enabled ? SuccessCode.TWO_FA_ENABLED : SuccessCode.TWO_FA_DISABLED);
  });

  r.post("/reset-student-password", authenticate, authorize("assistant"), async (c) => {
    const { studentId } = await parseBody(c, resetStudentPasswordSchema);
    const facultyId = c.get("user").facultyId;
    if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const result = await svc.resetStudentPassword(Number(studentId), facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, SuccessCode.STUDENT_PASSWORD_RESET, { extra: { temporaryPassword: result.value.temporaryPassword } });
  });

  r.patch("/approve-student/:id", authenticate, authorize("assistant", "faculty_manager"), async (c) => {
    const user = c.get("user");
    if (!user.facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
    const { id } = parseParams(c, z.object({ id: z.string().regex(/^\d+$/) }));
    const result = await svc.approveStudent(Number(id), user.facultyId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, SuccessCode.STUDENT_APPROVED);
  });

  r.post("/change-password", authenticate, authorize("student"), async (c) => {
    const body = await parseBody(c, changePasswordSchema);
    const result = await svc.changeStudentPassword(c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, SuccessCode.PASSWORD_CHANGED);
  });

  r.post("/change-password-assistant", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, changePasswordSchema);
    const result = await svc.changeAssistantPassword(c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, SuccessCode.PASSWORD_CHANGED);
  });

  r.get("/assistant-profile", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.getAssistantProfile(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/assistant-profile", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, updateAssistantProfileSchema);
    const result = await svc.updateAssistantProfile(c.get("user").sub, { firstName: body.firstName, lastName: body.lastName, email: body.email, universityId: body.universityId, facultyId: body.facultyId });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, SuccessCode.PROFILE_UPDATED);
  });

  r.post("/deactivate-account", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, deactivateSchema);
    const result = await svc.deactivateAssistant(c.get("user").sub, body.password);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, SuccessCode.ACCOUNT_DEACTIVATED);
  });

  r.get("/student-profile", authenticate, authorize("student"), async (c) => {
    const result = await svc.getStudentProfile(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/student-profile", authenticate, authorize("student"), async (c) => {
    const body = await parseBody(c, updateStudentProfileSchema);
    const result = await svc.updateStudentProfile(c.get("user").sub, { firstName: body.firstName, lastName: body.lastName, grupa: body.grupa ?? null, universityId: body.universityId, facultyId: body.facultyId });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, SuccessCode.PROFILE_UPDATED);
  });

  r.post("/deactivate-student-account", authenticate, authorize("student"), async (c) => {
    const body = await parseBody(c, deactivateSchema);
    const result = await svc.deactivateStudent(c.get("user").sub, body.password);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, SuccessCode.ACCOUNT_DEACTIVATED);
  });

  r.post("/refresh", optionalAuthenticate, async (c) => {
    const body = await parseBody(c, refreshSessionSchema);
    if (body.refreshToken) {
      const result = await svc.refreshSession(body.refreshToken);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return c.json(result.value);
    }
    const user = c.get("user");
    if (!user) return sendError(c, structuredError(MessageCode.REFRESH_TOKEN_REQUIRED), 401);
    if (user.role !== "assistant" && user.role !== "student") return sendError(c, structuredError(MessageCode.UNSUPPORTED_ROLE), 403);
    const result = await svc.refreshToken(user.sub, user.role);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/admin-profile", authenticate, authorize("super_admin"), async (c) => {
    const result = await svc.getAdminProfile(c.get("user").sub, "super_admin");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/request-password-reset", async (c) => {
    const body = await parseBody(c, requestPasswordResetSchema);
    await svc.requestPasswordReset(body.email);
    return sendSuccess(c, SuccessCode.PASSWORD_RESET_LINK_SENT);
  });

  r.post("/confirm-password-reset", async (c) => {
    const body = await parseBody(c, confirmPasswordResetSchema);
    const result = await svc.confirmPasswordReset(body.token, body.newPassword);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return sendSuccess(c, SuccessCode.PASSWORD_RESET_SUCCESSFUL);
  });

  // Mount TOTP + QR sub-router
  r.route("/", createAuthTotpRouter(svc, twoFactorService));

  return r;
}
