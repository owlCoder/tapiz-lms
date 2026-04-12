import { Response, Router, NextFunction } from "express";
import type { IBackupService } from "../Domain/services/IBackupService";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";
import { SubjectBackupDto } from "../Domain/dto/SubjectBackupDto";

export class BackupRouter {
  readonly router: Router;

  constructor(private readonly backupService: IBackupService) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, backupService: svc } = this;

    // GET /api/backup/subjects/:id — export full subject backup as JSON
    r.get(
      "/subjects/:id",
      authenticate,
      authorize("assistant"),
      async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
          const subjectId = parseInt(req.params.id as string);
          const result = await svc.exportSubject(req.user!.sub, subjectId);
          if (!result.ok) return sendError(res, result.error, result.statusCode);

          const filename = `backup-subject-${subjectId}-${new Date().toISOString().slice(0, 10)}.json`;
          res.setHeader("Content-Type", "application/json");
          res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
          res.json(result.value);
        } catch (e) {
          next(e);
        }
      },
    );

    // POST /api/backup/subjects/:id/restore — restore subject from uploaded JSON backup
    r.post(
      "/subjects/:id/restore",
      authenticate,
      authorize("assistant"),
      async (req: AuthRequest, res: Response, next: NextFunction) => {
        try {
          const subjectId = parseInt(req.params.id as string);
          const backup = req.body as SubjectBackupDto;

          if (!backup || typeof backup !== "object") {
            return sendError(res, "Telo zahteva mora biti JSON backup objekat", 400);
          }

          const result = await svc.restoreSubject(req.user!.sub, subjectId, backup);
          if (!result.ok) return sendError(res, result.error, result.statusCode);

          res.json({
            message: "Restauracija uspešno završena",
            ...result.value,
          });
        } catch (e) {
          next(e);
        }
      },
    );
  }
}
