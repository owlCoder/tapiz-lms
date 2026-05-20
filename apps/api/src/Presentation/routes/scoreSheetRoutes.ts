import { Hono } from "hono";
import type { IScoreSheetService } from "../../Domain/services/scoresheet/IScoreSheetService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { intParam, intQuery } from "../middleware/params";

export function createScoreSheetRouter(scoreSheetService: IScoreSheetService): Hono {
  const r = new Hono();
  const svc = scoreSheetService;

  r.get("/student/subjects", authenticate, authorize("student"), async (c) => {
    const result = await svc.listSubjectsWithSheetsForStudent(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/student/sheet/:sheetId", authenticate, authorize("student"), async (c) => {
    const result = await svc.getSheetForStudent(c.get("user").sub, intParam(c.req.param("sheetId")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const subjectId = intQuery(c.req.query("subjectId"));
    if (!subjectId) return sendError(c, "subjectId je obavezan", 400);
    const result = await svc.listBySubject(c.get("user").sub, subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // Named routes before wildcard /:id
  r.post("/transfer", authenticate, authorize("assistant"), async (c) => {
    const { sourceSheetId, targetSheetId, columnMapping } = await c.req.json();
    if (!sourceSheetId || !targetSheetId || !Array.isArray(columnMapping))
      return sendError(c, "sourceSheetId, targetSheetId i columnMapping su obavezni", 400);
    const result = await svc.transferPoints(c.get("user").sub, sourceSheetId, targetSheetId, columnMapping);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.put("/cells", authenticate, authorize("assistant"), async (c) => {
    const { rowId, columnId, value } = await c.req.json();
    if (rowId == null || columnId == null) return sendError(c, "rowId i columnId su obavezni", 400);
    const result = await svc.setCellValue(c.get("user").sub, rowId, columnId, value ?? "");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.patch("/columns/:colId", authenticate, authorize("assistant"), async (c) => {
    const { name, maxPoints, formula, isHidden } = await c.req.json();
    const result = await svc.updateColumn(c.get("user").sub, intParam(c.req.param("colId")), { name, maxPoints, formula, isHidden });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.delete("/columns/:colId", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.deleteColumn(c.get("user").sub, intParam(c.req.param("colId")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.delete("/rows/:rowId", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.deleteRow(c.get("user").sub, intParam(c.req.param("rowId")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.get("/:id", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.getSheet(c.get("user").sub, intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/", authenticate, authorize("assistant"), async (c) => {
    const { subjectId, name, academicYear } = await c.req.json();
    if (!subjectId || !name || !academicYear) return sendError(c, "subjectId, name i academicYear su obavezni", 400);
    const result = await svc.createSheet(c.get("user").sub, subjectId, name, academicYear);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/:id/rename", authenticate, authorize("assistant"), async (c) => {
    const { name } = await c.req.json();
    if (!name) return sendError(c, "name je obavezan", 400);
    const result = await svc.renameSheet(c.get("user").sub, intParam(c.req.param("id")), name);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.post("/:id/restore-snapshot", authenticate, authorize("assistant"), async (c) => {
    const { snapshot } = await c.req.json();
    if (!snapshot) return sendError(c, "snapshot je obavezan", 400);
    const result = await svc.restoreSnapshot(c.get("user").sub, intParam(c.req.param("id")), snapshot);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.deleteSheet(c.get("user").sub, intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.post("/:id/columns", authenticate, authorize("assistant"), async (c) => {
    const { name, type, maxPoints, formula } = await c.req.json();
    if (!name || !type) return sendError(c, "name i type su obavezni", 400);
    const result = await svc.addColumn(c.get("user").sub, intParam(c.req.param("id")), name, type, maxPoints ?? null, formula ?? null);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.post("/:id/columns/reorder", authenticate, authorize("assistant"), async (c) => {
    const { orderedIds } = await c.req.json();
    if (!Array.isArray(orderedIds)) return sendError(c, "orderedIds je obavezan", 400);
    const result = await svc.reorderColumns(c.get("user").sub, intParam(c.req.param("id")), orderedIds);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.post("/:id/rows", authenticate, authorize("assistant"), async (c) => {
    const { studentId, studentName, indexNumber } = await c.req.json();
    const result = await svc.addRow(c.get("user").sub, intParam(c.req.param("id")), studentId ?? null, studentName ?? null, indexNumber ?? null);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.post("/:id/import-students", authenticate, authorize("assistant"), async (c) => {
    const result = await svc.importStudents(c.get("user").sub, intParam(c.req.param("id")));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
