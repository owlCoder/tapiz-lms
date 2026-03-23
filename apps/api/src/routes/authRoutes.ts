import { Request, Response, Router, NextFunction } from "express";
import { StudentRepository } from "../Database/repositories/StudentRepository";
import { AssistantRepository } from "../Database/repositories/AssistantRepository";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";
import { AuthService } from "../services/AuthService";

const router = Router();
const authService = new AuthService(new StudentRepository(), new AssistantRepository());

router.post("/register", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { smer, indexNumber, enrollmentYear, lastName, firstName, email, password } = req.body;
    if (!smer || !indexNumber || !enrollmentYear || !lastName || !firstName || !email || !password) {
      return sendError(res, "Sva polja su obavezna", 400);
    }
    const result = await authService.registerStudent({
      smer, indexNumber: parseInt(indexNumber), enrollmentYear: parseInt(enrollmentYear),
      lastName, firstName, email, password,
    });
    if (!result.ok) return sendError(res, result.error, result.statusCode);
    res.status(201).json({ message: "Registracija uspešna" });
  } catch (e) { next(e); }
});

router.post("/login", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) return sendError(res, "Email i lozinka su obavezni", 400);
    const result = await authService.login(email, password);
    if (!result.ok) return sendError(res, result.error, result.statusCode);
    res.json(result.value);
  } catch (e) { next(e); }
});

router.post("/verify-2fa", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, code } = req.body;
    if (!email || !code) return sendError(res, "Email i kod su obavezni", 400);
    const result = await authService.verify2FA(email, code);
    if (!result.ok) return sendError(res, result.error, 403);
    res.json(result.value);
  } catch (e) { next(e); }
});

router.get("/2fa-status", authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const role = req.user!.role as "assistant" | "student";
      const result = await authService.get2FAStatus(req.user!.sub, role);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ enabled: result.value });
    } catch (e) { next(e); }
  },
);

router.post("/toggle-2fa", authenticate,
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { enabled } = req.body;
      if (typeof enabled !== "boolean") return sendError(res, "enabled mora biti boolean", 400);
      const role = req.user!.role as "assistant" | "student";
      const result = await authService.toggle2FA(req.user!.sub, role, enabled);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: enabled ? "2FA je uključena" : "2FA je isključena" });
    } catch (e) { next(e); }
  },
);

router.post("/seed-assistant", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password, firstName, lastName, secretKey } = req.body;
    const result = await authService.seedAssistant(email, password, firstName, lastName, secretKey);
    if (!result.ok) return sendError(res, result.error, result.statusCode);
    res.status(201).json({ message: "Asistent kreiran" });
  } catch (e) { next(e); }
});

router.post("/reset-student-password", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { studentId } = req.body;
      if (!studentId) return sendError(res, "studentId je obavezan", 400);
      const result = await authService.resetStudentPassword(parseInt(studentId));
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: result.value });
    } catch (e) { next(e); }
  },
);

router.post("/change-password", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) return sendError(res, "Sva polja su obavezna", 400);
      const result = await authService.changeStudentPassword(req.user!.sub, { currentPassword, newPassword });
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Lozinka je uspešno promenjena" });
    } catch (e) { next(e); }
  },
);

router.post("/change-password-assistant", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) return sendError(res, "Sva polja su obavezna", 400);
      const result = await authService.changeAssistantPassword(req.user!.sub, { currentPassword, newPassword });
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Lozinka je uspešno promenjena" });
    } catch (e) { next(e); }
  },
);

router.get("/assistant-profile", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await authService.getAssistantProfile(req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

router.post("/deactivate-account", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { password } = req.body;
      if (!password) return sendError(res, "Lozinka je obavezna", 400);
      const result = await authService.deactivateAssistant(req.user!.sub, password);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Nalog je deaktiviran" });
    } catch (e) { next(e); }
  },
);

router.get("/student-profile", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const result = await authService.getStudentProfile(req.user!.sub);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json(result.value);
    } catch (e) { next(e); }
  },
);

router.post("/deactivate-student-account", authenticate, authorize("student"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { password } = req.body;
      if (!password) return sendError(res, "Lozinka je obavezna", 400);
      const result = await authService.deactivateStudent(req.user!.sub, password);
      if (!result.ok) return sendError(res, result.error, result.statusCode);
      res.json({ message: "Nalog je deaktiviran" });
    } catch (e) { next(e); }
  },
);

export default router;