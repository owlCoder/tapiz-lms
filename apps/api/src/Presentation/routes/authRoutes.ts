import { Hono } from "hono";
import type { IAuthService } from "../../Domain/services/facades/IAuthService";
import { TwoFactorMethod } from "../../Domain/services/auth/twofa/ITwoFactorService";
import type { ITwoFactorService } from "../../Domain/services/auth/twofa/ITwoFactorService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import jwt from "jsonwebtoken";
import type { ISuperAdminRepository } from "../../Domain/repositories/ISuperAdminRepository";
import type { IFacultyManagerRepository } from "../../Domain/repositories/IFacultyManagerRepository";
import type { IFacultyRepository } from "../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../Domain/repositories/institution/IUniversityRepository";
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyPayload = any;

const JWT_SECRET = process.env.JWT_SECRET ?? "secret";

export function createAuthRouter(authService: IAuthService, superAdminRepo?: ISuperAdminRepository, twoFactorService?: ITwoFactorService, facultyManagerRepo?: IFacultyManagerRepository, facultyRepo?: IFacultyRepository, universityRepo?: IUniversityRepository): Hono {
  const r = new Hono();
  const svc = authService;

  r.post("/register", async (c) => {
    const { smer, indexNumber, enrollmentYear, lastName, firstName, email, password, grupa } = await c.req.json();
    if (!smer || !indexNumber || !enrollmentYear || !lastName || !firstName || !email || !password)
      return sendError(c, "Sva polja su obavezna", 400);
    const result = await svc.registerStudent({
      smer, indexNumber: parseInt(indexNumber), enrollmentYear: parseInt(enrollmentYear),
      lastName, firstName, email, password,
      grupa: grupa !== undefined && grupa !== null ? parseInt(grupa) : null,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Registracija uspešna" }, 201);
  });

  r.post("/login", async (c) => {
    const { email, password } = await c.req.json();
    const result = await svc.login(email, password);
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
    const { currentPassword, newPassword } = await c.req.json();
    if (!currentPassword || !newPassword) return sendError(c, "Sva polja su obavezna", 400);
    const result = await svc.changeStudentPassword(c.get("user").sub, { currentPassword, newPassword });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Lozinka je uspešno promenjena" });
  });

  r.post("/change-password-assistant", authenticate, authorize("assistant"), async (c) => {
    const { currentPassword, newPassword } = await c.req.json();
    if (!currentPassword || !newPassword) return sendError(c, "Sva polja su obavezna", 400);
    const result = await svc.changeAssistantPassword(c.get("user").sub, { currentPassword, newPassword });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Lozinka je uspešno promenjena" });
  });

  r.get("/assistant-profile", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.getAssistantProfile(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/assistant-profile", authenticate, authorize("assistant"), async (c) => {
    const { firstName, lastName, email, universityId, facultyId } = await c.req.json();
    const result = await svc.updateAssistantProfile(c.get("user").sub, { firstName, lastName, email, universityId: universityId ?? undefined, facultyId: facultyId ?? undefined });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Podaci su uspešno ažurirani" });
  });

  r.post("/deactivate-account", authenticate, authorize("assistant"), async (c) => {
    const { password } = await c.req.json();
    if (!password) return sendError(c, "Lozinka je obavezna", 400);
    const result = await svc.deactivateAssistant(c.get("user").sub, password);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Nalog je deaktiviran" });
  });

  r.get("/student-profile", authenticate, authorize("student"), async (c) => {
    const result = await svc.getStudentProfile(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/student-profile", authenticate, authorize("student"), async (c) => {
    const { firstName, lastName, grupa, universityId, facultyId } = await c.req.json();
    const grupaVal = grupa !== undefined ? (grupa === null ? null : parseInt(String(grupa), 10)) : undefined;
    const result = await svc.updateStudentProfile(c.get("user").sub, { firstName, lastName, grupa: grupaVal, universityId: universityId ?? undefined, facultyId: facultyId ?? undefined });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Podaci su uspešno ažurirani" });
  });

  r.post("/deactivate-student-account", authenticate, authorize("student"), async (c) => {
    const { password } = await c.req.json();
    if (!password) return sendError(c, "Lozinka je obavezna", 400);
    const result = await svc.deactivateStudent(c.get("user").sub, password);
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
    if (!superAdminRepo) return sendError(c, "Nije dostupno", 503);
    const result = await superAdminRepo.findById(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (!result.value) return sendError(c, "Admin nije pronađen", 404);
    const { passwordHash: _, totpSecret: __, totpRecoveryCodes: ___, ...safe } = result.value;
    return c.json(safe);
  });

  r.post("/request-password-reset", async (c) => {
    const { email } = await c.req.json();
    if (!email) return sendError(c, "Email je obavezan", 400);
    await svc.requestPasswordReset(email);
    return c.json({ message: "Ako email postoji, link za reset je poslat" });
  });

  r.post("/confirm-password-reset", async (c) => {
    const { token, newPassword } = await c.req.json();
    if (!token || !newPassword) return sendError(c, "Token i nova lozinka su obavezni", 400);
    const result = await svc.confirmPasswordReset(token, newPassword);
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

    let email: string;
    if (payload.role === "faculty_manager") {
      if (!facultyManagerRepo) return sendError(c, "Nije dostupno", 503);
      const fmResult = await facultyManagerRepo.findById(payload.sub);
      if (!fmResult.ok || !fmResult.value) return sendError(c, "Menadžer nije pronađen", 404);
      email = fmResult.value.email;
    } else {
      if (!superAdminRepo) return sendError(c, "Nije dostupno", 503);
      const saResult = await superAdminRepo.findById(payload.sub);
      if (!saResult.ok || !saResult.value) return sendError(c, "Admin nije pronađen", 404);
      email = saResult.value.email;
    }

    const result = await twoFactorService.initAdminTotpSetup(payload.sub, email);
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

    const result = await twoFactorService.confirmAdminTotpSetup(payload.sub, totpCode);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const { hashedCodes, secret, plainCodes } = result.value;

    if (payload.role === "faculty_manager") {
      if (!facultyManagerRepo) return sendError(c, "Nije dostupno", 503);
      await facultyManagerRepo.updateTotp(payload.sub, secret, JSON.stringify(hashedCodes));
      const fmResult = await facultyManagerRepo.findById(payload.sub);
      if (!fmResult.ok || !fmResult.value) return sendError(c, "Menadžer nije pronađen", 404);
      const fm = fmResult.value;
      let fmPlan = "starter";
      let facShortName: string | null = null, facName: string | null = null;
      let univId: number | null = null, univShortName: string | null = null, univName: string | null = null;
      if (facultyRepo) {
        const fac = await facultyRepo.findById(fm.facultyId);
        if (fac.ok && fac.value) {
          facShortName = fac.value.shortName ?? null;
          facName = fac.value.name ?? null;
          univId = fac.value.universityId ?? null;
          if (fac.value.licenseActive && (!fac.value.licenseExpiresAt || fac.value.licenseExpiresAt > new Date())) {
            fmPlan = fac.value.plan ?? "starter";
          }
        }
        if (univId && universityRepo) {
          const univ = await universityRepo.findById(univId);
          if (univ.ok && univ.value) {
            univShortName = univ.value.shortName ?? null;
            univName = univ.value.name ?? null;
            if (fmPlan === "starter" && univ.value.licenseActive && (!univ.value.licenseExpiresAt || univ.value.licenseExpiresAt > new Date())) {
              fmPlan = univ.value.plan ?? "starter";
            }
          }
        }
      }
      const token = jwt.sign(
        { sub: fm.id, email: fm.email, role: "faculty_manager", firstName: fm.firstName, lastName: fm.lastName, plan: fmPlan, universityId: univId, universityShortName: univShortName, universityName: univName, facultyId: fm.facultyId, facultyShortName: facShortName, facultyName: facName, departmentId: null, chairId: null },
        JWT_SECRET,
        { expiresIn: "8h" },
      );
      return c.json({ token, role: "faculty_manager", firstName: fm.firstName, lastName: fm.lastName, recoveryCodes: plainCodes });
    }

    if (!superAdminRepo) return sendError(c, "Nije dostupno", 503);
    await superAdminRepo.updateTotp(payload.sub, secret, JSON.stringify(hashedCodes));
    const saResult = await superAdminRepo.findById(payload.sub);
    if (!saResult.ok || !saResult.value) return sendError(c, "Admin nije pronađen", 404);
    const sa = saResult.value;
    const token = jwt.sign(
      { sub: sa.id, email: sa.email, role: "super_admin", firstName: sa.firstName, lastName: sa.lastName, plan: "institution", universityId: null, universityShortName: null, universityName: null, facultyId: null, facultyShortName: null, facultyName: null, departmentId: null, chairId: null },
      JWT_SECRET,
      { expiresIn: "8h" },
    );
    return c.json({ token, role: "super_admin", firstName: sa.firstName, lastName: sa.lastName, recoveryCodes: plainCodes });
  });

  return r;
}
