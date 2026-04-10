import { Request, Response, Router, NextFunction } from "express";
import type { IAuthService } from "../Domain/services/IAuthService";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

export class AuthRouter {
  readonly router: Router;

  constructor(private readonly authService: IAuthService) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, authService: svc } = this;

    r.post("/register", async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { smer, indexNumber, enrollmentYear, lastName, firstName, email, password } = req.body;
        if (!smer || !indexNumber || !enrollmentYear || !lastName || !firstName || !email || !password)
          return sendError(res, "Sva polja su obavezna", 400);
        const result = await svc.registerStudent({
          smer, indexNumber: parseInt(indexNumber), enrollmentYear: parseInt(enrollmentYear),
          lastName, firstName, email, password,
        });
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.status(201).json({ message: "Registracija uspešna" });
      } catch (e) { next(e); }
    });

    r.post("/login", async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { email, password } = req.body;
        if (!email || !password) return sendError(res, "Email i lozinka su obavezni", 400);
        const result = await svc.login(email, password);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.post("/verify-2fa", async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { email, code } = req.body;
        if (!email || !code) return sendError(res, "Email i kod su obavezni", 400);
        const result = await svc.verify2FA(email, code);
        if (!result.ok) return sendError(res, result.error, 403);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/2fa-status", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const role = req.user!.role as "assistant" | "student";
        const result = await svc.get2FAStatus(req.user!.sub, role);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ enabled: result.value });
      } catch (e) { next(e); }
    });

    r.post("/toggle-2fa", authenticate, async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { enabled } = req.body;
        if (typeof enabled !== "boolean") return sendError(res, "enabled mora biti boolean", 400);
        const role = req.user!.role as "assistant" | "student";
        const result = await svc.toggle2FA(req.user!.sub, role, enabled);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ message: enabled ? "2FA je uključena" : "2FA je isključena" });
      } catch (e) { next(e); }
    });

    r.post("/seed-assistant", async (req: Request, res: Response, next: NextFunction) => {
      try {
        const { email, password, firstName, lastName, secretKey } = req.body;
        const result = await svc.seedAssistant(email, password, firstName, lastName, secretKey);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.status(201).json({ message: "Asistent kreiran" });
      } catch (e) { next(e); }
    });

    r.post("/reset-student-password", authenticate, authorize("assistant"),
      async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
          const { studentId } = req.body;
          if (!studentId) return sendError(res, "studentId je obavezan", 400);
          const result = await svc.resetStudentPassword(parseInt(studentId));
          if (!result.ok) return sendError(res, result.error, result.statusCode);
          res.json({ message: result.value });
        } catch (e) { next(e); }
      });

    r.post("/change-password", authenticate, authorize("student"),
      async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
          const { currentPassword, newPassword } = req.body;
          if (!currentPassword || !newPassword) return sendError(res, "Sva polja su obavezna", 400);
          const result = await svc.changeStudentPassword(req.user!.sub, { currentPassword, newPassword });
          if (!result.ok) return sendError(res, result.error, result.statusCode);
          res.json({ message: "Lozinka je uspešno promenjena" });
        } catch (e) { next(e); }
      });

    r.post("/change-password-assistant", authenticate, authorize("assistant"),
      async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
          const { currentPassword, newPassword } = req.body;
          if (!currentPassword || !newPassword) return sendError(res, "Sva polja su obavezna", 400);
          const result = await svc.changeAssistantPassword(req.user!.sub, { currentPassword, newPassword });
          if (!result.ok) return sendError(res, result.error, result.statusCode);
          res.json({ message: "Lozinka je uspešno promenjena" });
        } catch (e) { next(e); }
      });

    r.get("/assistant-profile", authenticate, authorize("assistant"),
      async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
          const result = await svc.getAssistantProfile(req.user!.sub);
          if (!result.ok) return sendError(res, result.error, result.statusCode);
          res.json(result.value);
        } catch (e) { next(e); }
      });

    r.post("/deactivate-account", authenticate, authorize("assistant"),
      async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
          const { password } = req.body;
          if (!password) return sendError(res, "Lozinka je obavezna", 400);
          const result = await svc.deactivateAssistant(req.user!.sub, password);
          if (!result.ok) return sendError(res, result.error, result.statusCode);
          res.json({ message: "Nalog je deaktiviran" });
        } catch (e) { next(e); }
      });

    r.get("/student-profile", authenticate, authorize("student"),
      async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
          const result = await svc.getStudentProfile(req.user!.sub);
          if (!result.ok) return sendError(res, result.error, result.statusCode);
          res.json(result.value);
        } catch (e) { next(e); }
      });

    r.post("/deactivate-student-account", authenticate, authorize("student"),
      async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
          const { password } = req.body;
          if (!password) return sendError(res, "Lozinka je obavezna", 400);
          const result = await svc.deactivateStudent(req.user!.sub, password);
          if (!result.ok) return sendError(res, result.error, result.statusCode);
          res.json({ message: "Nalog je deaktiviran" });
        } catch (e) { next(e); }
      });

    r.post("/refresh", authenticate,
      async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
          const role = req.user!.role as "assistant" | "student";
          const result = await svc.refreshToken(req.user!.sub, role);
          if (!result.ok) return sendError(res, result.error, result.statusCode);
          res.json(result.value);
        } catch (e) { next(e); }
      });
  }
}
