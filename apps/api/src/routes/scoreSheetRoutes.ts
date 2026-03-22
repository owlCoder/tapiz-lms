import { Router, Response, NextFunction } from "express";
import { authenticate, authorize, AuthRequest } from "../middlewares/auth";
import { sendError } from "../middlewares/errorHandler";
import { ScoreSheetService } from "../services/ScoreSheetService";

const router = Router();
const svc = new ScoreSheetService();

function param(p: string | string[]): string { return Array.isArray(p) ? p[0] : p; }

// GET /api/score-sheets?subjectId=X
router.get("/", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const subjectId = parseInt(param(req.query.subjectId as string));
      if (!subjectId) return sendError(res, "subjectId je obavezan", 400);
      const r = await svc.listBySubject(req.user!.sub, subjectId);
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json(r.value);
    } catch (e) { next(e); }
  },
);

// GET /api/score-sheets/:id
router.get("/:id", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const r = await svc.getSheet(req.user!.sub, parseInt(param(req.params.id)));
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json(r.value);
    } catch (e) { next(e); }
  },
);

// POST /api/score-sheets
router.post("/", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { subjectId, name, academicYear } = req.body;
      if (!subjectId || !name || !academicYear) return sendError(res, "subjectId, name i academicYear su obavezni", 400);
      const r = await svc.createSheet(req.user!.sub, subjectId, name, academicYear);
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.status(201).json(r.value);
    } catch (e) { next(e); }
  },
);

// PATCH /api/score-sheets/:id/rename
router.patch("/:id/rename", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { name } = req.body;
      if (!name) return sendError(res, "name je obavezan", 400);
      const r = await svc.renameSheet(req.user!.sub, parseInt(param(req.params.id)), name);
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json({ ok: true });
    } catch (e) { next(e); }
  },
);

// DELETE /api/score-sheets/:id
router.delete("/:id", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const r = await svc.deleteSheet(req.user!.sub, parseInt(param(req.params.id)));
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json({ ok: true });
    } catch (e) { next(e); }
  },
);

// POST /api/score-sheets/:id/columns
router.post("/:id/columns", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { name, type, maxPoints, formula } = req.body;
      if (!name || !type) return sendError(res, "name i type su obavezni", 400);
      const r = await svc.addColumn(req.user!.sub, parseInt(param(req.params.id)), name, type, maxPoints ?? null, formula ?? null);
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.status(201).json(r.value);
    } catch (e) { next(e); }
  },
);

// PATCH /api/score-sheets/columns/:colId
router.patch("/columns/:colId", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { name, maxPoints, formula, isHidden } = req.body;
      const r = await svc.updateColumn(req.user!.sub, parseInt(param(req.params.colId)), { name, maxPoints, formula, isHidden });
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json({ ok: true });
    } catch (e) { next(e); }
  },
);

// POST /api/score-sheets/:id/columns/reorder
router.post("/:id/columns/reorder", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { orderedIds } = req.body;
      if (!Array.isArray(orderedIds)) return sendError(res, "orderedIds je obavezan", 400);
      const r = await svc.reorderColumns(req.user!.sub, parseInt(param(req.params.id)), orderedIds);
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json({ ok: true });
    } catch (e) { next(e); }
  },
);

// DELETE /api/score-sheets/columns/:colId
router.delete("/columns/:colId", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const r = await svc.deleteColumn(req.user!.sub, parseInt(param(req.params.colId)));
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json({ ok: true });
    } catch (e) { next(e); }
  },
);

// POST /api/score-sheets/:id/rows
router.post("/:id/rows", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { studentId, studentName, indexNumber } = req.body;
      const r = await svc.addRow(req.user!.sub, parseInt(param(req.params.id)), studentId ?? null, studentName ?? null, indexNumber ?? null);
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.status(201).json(r.value);
    } catch (e) { next(e); }
  },
);

// DELETE /api/score-sheets/rows/:rowId
router.delete("/rows/:rowId", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const r = await svc.deleteRow(req.user!.sub, parseInt(param(req.params.rowId)));
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json({ ok: true });
    } catch (e) { next(e); }
  },
);

// PUT /api/score-sheets/cells
router.put("/cells", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { rowId, columnId, value } = req.body;
      if (rowId == null || columnId == null) return sendError(res, "rowId i columnId su obavezni", 400);
      const r = await svc.setCellValue(req.user!.sub, rowId, columnId, value ?? "");
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json({ ok: true });
    } catch (e) { next(e); }
  },
);

// POST /api/score-sheets/:id/import-students
router.post("/:id/import-students", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const r = await svc.importStudents(req.user!.sub, parseInt(param(req.params.id)));
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json(r.value);
    } catch (e) { next(e); }
  },
);

// POST /api/score-sheets/transfer
router.post("/transfer", authenticate, authorize("assistant"),
  async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const { sourceSheetId, targetSheetId, columnMapping } = req.body;
      if (!sourceSheetId || !targetSheetId || !Array.isArray(columnMapping)) {
        return sendError(res, "sourceSheetId, targetSheetId i columnMapping su obavezni", 400);
      }
      const r = await svc.transferPoints(req.user!.sub, sourceSheetId, targetSheetId, columnMapping);
      if (!r.ok) return sendError(res, r.error, r.statusCode);
      res.json(r.value);
    } catch (e) { next(e); }
  },
);

export default router;
