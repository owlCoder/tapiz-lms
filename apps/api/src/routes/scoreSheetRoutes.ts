import { Router, Response, NextFunction } from "express";
import type { IScoreSheetService } from "../Domain/services/IScoreSheetService";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";

function param(p: string | string[]): string { return Array.isArray(p) ? p[0] : p; }

export class ScoreSheetRouter {
  readonly router: Router;

  constructor(private readonly scoreSheetService: IScoreSheetService) {
    this.router = Router();
    this.register();
  }

  private register(): void {
    const { router: r, scoreSheetService: svc } = this;

    // ── Student read-only endpoints ──────────────────────────────────────────

    // List all subjects (that have sheets) the student is enrolled in
    r.get("/student/subjects", authenticate, authorize("student"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.listSubjectsWithSheetsForStudent(req.user!.sub);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    // Get one sheet — only the row belonging to this student
    r.get("/student/sheet/:sheetId", authenticate, authorize("student"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getSheetForStudent(req.user!.sub, parseInt(param(req.params.sheetId)));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    // ── Assistant endpoints ──────────────────────────────────────────────────

    r.get("/", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const subjectId = parseInt(param(req.query.subjectId as string));
        if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
        const result = await svc.listBySubject(req.user!.sub, subjectId);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.get("/:id", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.getSheet(req.user!.sub, parseInt(param(req.params.id)));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.post("/", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { subjectId, name, academicYear } = req.body;
        if (!subjectId || !name || !academicYear) return sendError(res, "subjectId, name i academicYear su obavezni", 400);
        const result = await svc.createSheet(req.user!.sub, subjectId, name, academicYear);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.status(201).json(result.value);
      } catch (e) { next(e); }
    });

    r.patch("/:id/rename", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { name } = req.body;
        if (!name) return sendError(res, "name je obavezan", 400);
        const result = await svc.renameSheet(req.user!.sub, parseInt(param(req.params.id)), name);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ ok: true });
      } catch (e) { next(e); }
    });

    r.delete("/:id", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.deleteSheet(req.user!.sub, parseInt(param(req.params.id)));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ ok: true });
      } catch (e) { next(e); }
    });

    r.post("/:id/columns", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { name, type, maxPoints, formula } = req.body;
        if (!name || !type) return sendError(res, "name i type su obavezni", 400);
        const result = await svc.addColumn(req.user!.sub, parseInt(param(req.params.id)), name, type, maxPoints ?? null, formula ?? null);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.status(201).json(result.value);
      } catch (e) { next(e); }
    });

    r.patch("/columns/:colId", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { name, maxPoints, formula, isHidden } = req.body;
        const result = await svc.updateColumn(req.user!.sub, parseInt(param(req.params.colId)), { name, maxPoints, formula, isHidden });
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ ok: true });
      } catch (e) { next(e); }
    });

    r.post("/:id/columns/reorder", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { orderedIds } = req.body;
        if (!Array.isArray(orderedIds)) return sendError(res, "orderedIds je obavezan", 400);
        const result = await svc.reorderColumns(req.user!.sub, parseInt(param(req.params.id)), orderedIds);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ ok: true });
      } catch (e) { next(e); }
    });

    r.delete("/columns/:colId", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.deleteColumn(req.user!.sub, parseInt(param(req.params.colId)));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ ok: true });
      } catch (e) { next(e); }
    });

    r.post("/:id/rows", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { studentId, studentName, indexNumber } = req.body;
        const result = await svc.addRow(req.user!.sub, parseInt(param(req.params.id)), studentId ?? null, studentName ?? null, indexNumber ?? null);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.status(201).json(result.value);
      } catch (e) { next(e); }
    });

    r.delete("/rows/:rowId", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.deleteRow(req.user!.sub, parseInt(param(req.params.rowId)));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ ok: true });
      } catch (e) { next(e); }
    });

    r.put("/cells", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { rowId, columnId, value } = req.body;
        if (rowId == null || columnId == null) return sendError(res, "rowId i columnId su obavezni", 400);
        const result = await svc.setCellValue(req.user!.sub, rowId, columnId, value ?? "");
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json({ ok: true });
      } catch (e) { next(e); }
    });

    r.post("/:id/import-students", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const result = await svc.importStudents(req.user!.sub, parseInt(param(req.params.id)));
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });

    r.post("/transfer", authenticate, authorize("assistant"), async (req: AuthRequest, res: Response, next: NextFunction) => {
      try {
        const { sourceSheetId, targetSheetId, columnMapping } = req.body;
        if (!sourceSheetId || !targetSheetId || !Array.isArray(columnMapping))
          return sendError(res, "sourceSheetId, targetSheetId i columnMapping su obavezni", 400);
        const result = await svc.transferPoints(req.user!.sub, sourceSheetId, targetSheetId, columnMapping);
        if (!result.ok) return sendError(res, result.error, result.statusCode);
        res.json(result.value);
      } catch (e) { next(e); }
    });
  }
}
