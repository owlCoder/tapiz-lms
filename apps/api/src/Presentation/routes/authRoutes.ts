import { Hono } from "hono";
import type { IAuthService } from "../../Domain/services/auth/IAuthService";
import { TwoFactorMethod } from "../../Domain/services/auth/twofa/ITwoFactorService";
import type { ITwoFactorService } from "../../Domain/services/auth/twofa/ITwoFactorService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { parseBody } from "../middleware/validate";
import {
  loginSchema, registerStudentSchema, changePasswordSchema,
  requestPasswordResetSchema, confirmPasswordResetSchema,
  updateAssistantProfileSchema, updateStudentProfileSchema, deactivateSchema,
} from "../schemas/authSchemas";
import jwt from "jsonwebtoken";
import { JWT_SECRET } from "../../shared/config";
import { randomUUID } from "crypto";
import { getValkeyClient } from "../../Infrastructure/cache/valkeyClient";
type AnyPayload = any;

const QR_TTL = 120; // sekundi
const QR_PREFIX = "qr:";

export function createAuthRouter(authService: IAuthService, twoFactorService?: ITwoFactorService): Hono {
  const r = new Hono();
  const svc = authService;

  r.post("/register", async (c) => {
    const body = await parseBody(c, registerStudentSchema);
    if (!body) return c.res;
    const result = await svc.registerStudent({
      smer: body.smer,
      indexNumber: parseInt(String(body.indexNumber)),
      enrollmentYear: parseInt(String(body.enrollmentYear)),
      lastName: body.lastName,
      firstName: body.firstName,
      email: body.email,
      password: body.password,
      grupa: body.grupa ?? null,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Registracija uspešna" }, 201);
  });

  r.post("/login", async (c) => {
    const body = await parseBody(c, loginSchema);
    if (!body) return c.res;
    const result = await svc.login(body.email, body.password);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/verify-2fa", async (c) => {
    const { email, code } = await c.req.json();
    if (!email || !code) return sendError(c, "Email i kod su obavezni", 400);
    const result = await svc.verify2FA(email, code);
    if (!result.ok) return sendError(c, result.error, 403);
    return c.json(result.value);
  });

  r.get("/2fa-status", authenticate, async (c) => {
    const user = c.get("user");
    const result = await svc.get2FAStatus(user.sub, user.role as "assistant" | "student");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/toggle-2fa", authenticate, async (c) => {
    const { enabled, method } = await c.req.json();
    if (typeof enabled !== "boolean") return sendError(c, "enabled mora biti boolean", 400);
    const user = c.get("user");
    const result = await svc.toggle2FA(user.sub, user.role as "assistant" | "student", enabled, method as TwoFactorMethod | undefined);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: enabled ? "2FA je uključena" : "2FA je isključena" });
  });

  // TOTP setup — step 1: get QR code + secret
  r.post("/2fa/totp/init", authenticate, async (c) => {
    const user = c.get("user");
    const result = await svc.initTotpSetup(user.sub, user.role as "assistant" | "student");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // TOTP setup — step 2: verify first code and persist secret + recovery codes
  r.post("/2fa/totp/confirm", authenticate, async (c) => {
    const { totpCode } = await c.req.json();
    if (!totpCode) return sendError(c, "totpCode je obavezan", 400);
    const user = c.get("user");
    const result = await svc.confirmTotpSetup(user.sub, user.role as "assistant" | "student", totpCode);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ recoveryCodes: result.value, message: "TOTP autentifikacija je aktivirana" });
  });

  r.post("/reset-student-password", authenticate, authorize("assistant"), async (c) => {
    const { studentId } = await c.req.json();
    if (!studentId) return sendError(c, "studentId je obavezan", 400);
    const result = await svc.resetStudentPassword(parseInt(studentId));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: result.value });
  });

  r.post("/change-password", authenticate, authorize("student"), async (c) => {
    const body = await parseBody(c, changePasswordSchema);
    if (!body) return c.res;
    const result = await svc.changeStudentPassword(c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Lozinka je uspešno promenjena" });
  });

  r.post("/change-password-assistant", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, changePasswordSchema);
    if (!body) return c.res;
    const result = await svc.changeAssistantPassword(c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Lozinka je uspešno promenjena" });
  });

  r.get("/assistant-profile", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.getAssistantProfile(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/assistant-profile", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, updateAssistantProfileSchema);
    if (!body) return c.res;
    const result = await svc.updateAssistantProfile(c.get("user").sub, { firstName: body.firstName, lastName: body.lastName, email: body.email, universityId: body.universityId, facultyId: body.facultyId });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Podaci su uspešno ažurirani" });
  });

  r.post("/deactivate-account", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, deactivateSchema);
    if (!body) return c.res;
    const result = await svc.deactivateAssistant(c.get("user").sub, body.password);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Nalog je deaktiviran" });
  });

  r.get("/student-profile", authenticate, authorize("student"), async (c) => {
    const result = await svc.getStudentProfile(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/student-profile", authenticate, authorize("student"), async (c) => {
    const body = await parseBody(c, updateStudentProfileSchema);
    if (!body) return c.res;
    const result = await svc.updateStudentProfile(c.get("user").sub, { firstName: body.firstName, lastName: body.lastName, grupa: body.grupa ?? null, universityId: body.universityId, facultyId: body.facultyId });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Podaci su uspešno ažurirani" });
  });

  r.post("/deactivate-student-account", authenticate, authorize("student"), async (c) => {
    const body = await parseBody(c, deactivateSchema);
    if (!body) return c.res;
    const result = await svc.deactivateStudent(c.get("user").sub, body.password);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Nalog je deaktiviran" });
  });

  r.post("/refresh", authenticate, async (c) => {
    const user = c.get("user");
    const result = await svc.refreshToken(user.sub, user.role as "assistant" | "student");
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
    if (!body) return c.res;
    await svc.requestPasswordReset(body.email);
    return c.json({ message: "Ako email postoji, link za reset je poslat" });
  });

  r.post("/confirm-password-reset", async (c) => {
    const body = await parseBody(c, confirmPasswordResetSchema);
    if (!body) return c.res;
    const result = await svc.confirmPasswordReset(body.token, body.newPassword);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Lozinka je uspešno resetovana" });
  });

  // Admin TOTP setup — uses tempToken from login (requiresTotpSetup flow)
  r.post("/admin/totp/init", async (c) => {
    if (!twoFactorService) return sendError(c, "Nije dostupno", 503);
    const authHeader = c.req.header("authorization");
    if (!authHeader?.startsWith("Bearer ")) return sendError(c, "Token je obavezan", 401);
    let payload: AnyPayload;
    try {
      payload = jwt.verify(authHeader.slice(7), JWT_SECRET);
    } catch {
      return sendError(c, "Nevažeći ili istekao token", 401);
    }
    if (!payload.temp || (payload.role !== "super_admin" && payload.role !== "faculty_manager")) {
      return sendError(c, "Nevažeći token", 403);
    }

    const result = await svc.initAdminTotpSetup(payload.sub, payload.role);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/admin/totp/confirm", async (c) => {
    if (!twoFactorService) return sendError(c, "Nije dostupno", 503);
    const authHeader = c.req.header("authorization");
    if (!authHeader?.startsWith("Bearer ")) return sendError(c, "Token je obavezan", 401);
    let payload: AnyPayload;
    try {
      payload = jwt.verify(authHeader.slice(7), JWT_SECRET);
    } catch {
      return sendError(c, "Nevažeći ili istekao token", 401);
    }
    if (!payload.temp || (payload.role !== "super_admin" && payload.role !== "faculty_manager")) {
      return sendError(c, "Nevažeći token", 403);
    }

    const { totpCode } = await c.req.json();
    if (!totpCode) return sendError(c, "totpCode je obavezan", 400);

    const result = await svc.confirmAdminTotpSetup(payload.sub, payload.role, totpCode);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const { token, role, firstName, lastName, recoveryCodes } = result.value;
    return c.json({ token, role, firstName, lastName, recoveryCodes });
  });

  // QR login — generisanje tokena (desktop)
  r.post("/qr/generate", async (c) => {
    const token = randomUUID();
    const redis = getValkeyClient();
    // status: "pending" | "confirmed:<jwt>"
    await redis.setex(`${QR_PREFIX}${token}`, QR_TTL, "pending");
    return c.json({ token, expiresIn: QR_TTL });
  });

  // QR login — potvrda (mobilni, mora biti ulogovan)
  r.post("/qr/confirm", authenticate, async (c) => {
    if (c.req.header("x-tapiz-client") !== "qr-confirm") return sendError(c, "Nevažeći zahtev", 403);
    const { token } = await c.req.json();
    if (!token || typeof token !== "string") return sendError(c, "token je obavezan", 400);
    const redis = getValkeyClient();
    const val = await redis.get(`${QR_PREFIX}${token}`);
    if (!val) return sendError(c, "QR kod je istekao ili ne postoji", 404);
    if (val !== "pending") return sendError(c, "QR kod je već iskorišćen", 409);

    const user = c.get("user") as AnyPayload;
    // Čuvamo JWT korisnika koji je potvrdio — desktop ga preuzima
    const confirmPayload = JSON.stringify({
      sub: user.sub, email: user.email, role: user.role,
      firstName: user.firstName, lastName: user.lastName,
      plan: user.plan ?? null,
      universityId: user.universityId ?? null, universityShortName: user.universityShortName ?? null, universityName: user.universityName ?? null,
      facultyId: user.facultyId ?? null, facultyShortName: user.facultyShortName ?? null, facultyName: user.facultyName ?? null,
      departmentId: user.departmentId ?? null, chairId: user.chairId ?? null,
    });
    // Generišemo svež JWT (8h) za desktop sesiju
    const desktopToken = jwt.sign(JSON.parse(confirmPayload), JWT_SECRET, { expiresIn: "8h" });
    // Čuvamo ga u Valkey; desktop polling ga preuzima (TTL 60s dovoljno)
    await redis.setex(`${QR_PREFIX}${token}`, 60, `confirmed:${desktopToken}`);
    return c.json({ ok: true });
  });

  // QR login — polling (desktop)
  r.get("/qr/poll/:token", async (c) => {
    const token = c.req.param("token");
    const redis = getValkeyClient();
    const val = await redis.get(`${QR_PREFIX}${token}`);
    if (!val) return c.json({ status: "expired" });
    if (val === "pending") return c.json({ status: "pending" });
    // format: "confirmed:<jwt>"
    const jwtToken = val.slice("confirmed:".length);
    let payload: AnyPayload;
    try { payload = jwt.verify(jwtToken, JWT_SECRET); } catch { return c.json({ status: "expired" }); }
    // Jednokratno preuzimanje — brišemo ključ
    await redis.del(`${QR_PREFIX}${token}`);
    return c.json({
      status: "confirmed",
      token: jwtToken,
      role: payload.role,
      firstName: payload.firstName,
      lastName: payload.lastName,
    });
  });

  return r;
}
