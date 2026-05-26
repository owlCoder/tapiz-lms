import { Hono } from "hono";
import type { IScoreSheetService } from "../../Domain/services/scoresheet/IScoreSheetService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../middleware/validate";
import {
  createSheetSchema, renameSheetSchema, restoreSnapshotSchema,
  addColumnSchema, updateColumnSchema, reorderColumnsSchema,
  setCellSchema, addRowSchema, transferSchema,
  columnIdParamSchema, rowIdParamSchema, sheetIdParamSchema,
  scoreSheetListQuerySchema, studentSheetIdParamSchema,
} from "../schemas/scoreSheetSchemas";

export function createScoreSheetRouter(scoreSheetService: IScoreSheetService): Hono {
  const r = new Hono();
  const svc = scoreSheetService;

  r.get("/student/subjects", authenticate, authorize("student"), async (c) => {
    const result = await svc.listSubjectsWithSheetsForStudent(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/student/sheet/:sheetId", authenticate, authorize("student"), async (c) => {
    const { sheetId } = parseParams(c, studentSheetIdParamSchema);
    const result = await svc.getSheetForStudent(c.get("user").sub, sheetId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const { subjectId } = parseQuery(c, scoreSheetListQuerySchema);
    const result = await svc.listBySubject(c.get("user").sub, subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // Named routes before wildcard /:id
  r.post("/transfer", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, transferSchema);
    if (!body) return c.res;
    const result = await svc.transferPoints(c.get("user").sub, body.sourceSheetId, body.targetSheetId, body.columnMapping);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.put("/cells", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, setCellSchema);
    if (!body) return c.res;
    const result = await svc.setCellValue(c.get("user").sub, body.rowId, body.columnId, body.value ?? "");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.patch("/columns/:colId", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, updateColumnSchema);
    if (!body) return c.res;
    const { colId } = parseParams(c, columnIdParamSchema);
    const result = await svc.updateColumn(c.get("user").sub, colId, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.delete("/columns/:colId", authenticate, authorize("assistant"), async (c) => {
    const { colId } = parseParams(c, columnIdParamSchema);
    const result = await svc.deleteColumn(c.get("user").sub, colId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.delete("/rows/:rowId", authenticate, authorize("assistant"), async (c) => {
    const { rowId } = parseParams(c, rowIdParamSchema);
    const result = await svc.deleteRow(c.get("user").sub, rowId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.get("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.getSheet(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, createSheetSchema);
    if (!body) return c.res;
    const result = await svc.createSheet(c.get("user").sub, body.subjectId, body.name, body.academicYear);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/:id/rename", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, renameSheetSchema);
    if (!body) return c.res;
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.renameSheet(c.get("user").sub, id, body.name);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.post("/:id/restore-snapshot", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, restoreSnapshotSchema);
    if (!body) return c.res;
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.restoreSnapshot(c.get("user").sub, id, body.snapshot);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.deleteSheet(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.post("/:id/columns", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, addColumnSchema);
    if (!body) return c.res;
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.addColumn(c.get("user").sub, id, body.name, body.type, body.maxPoints ?? null, body.formula ?? null);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.post("/:id/columns/reorder", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, reorderColumnsSchema);
    if (!body) return c.res;
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.reorderColumns(c.get("user").sub, id, body.orderedIds);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.post("/:id/rows", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, addRowSchema);
    if (!body) return c.res;
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.addRow(c.get("user").sub, id, body.studentId ?? null, body.studentName ?? null, body.indexNumber ?? null);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.post("/:id/import-students", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.importStudents(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/:id/lock", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.lockSheet(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.patch("/:id/unlock", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.unlockSheet(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  return r;
}
