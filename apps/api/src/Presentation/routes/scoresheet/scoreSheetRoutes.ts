import { Hono } from "hono";
import type { IScoreSheetService } from "../../../Domain/services/scoresheet/IScoreSheetService";
import type { IBulkGradeImportService } from "../../../Domain/services/scoresheet/IBulkGradeImportService";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams, parseQuery, checkUploadMime, checkUploadSize } from "../../middleware/validate";
import {
  createSheetSchema, renameSheetSchema, restoreSnapshotSchema,
  addColumnSchema, updateColumnSchema, reorderColumnsSchema,
  setCellSchema, addRowSchema, updateRowSchema, transferSchema,
  columnIdParamSchema, rowIdParamSchema, sheetIdParamSchema,
  scoreSheetListQuerySchema, studentSheetIdParamSchema,
  bulkGradeImportContextSchema, bulkGradeCommitSchema,
} from "../../schemas/scoresheet/scoreSheetSchemas";

export function createScoreSheetRouter(
  scoreSheetService: IScoreSheetService,
  bulkGradeImportService: IBulkGradeImportService,
): Hono {
  const r = new Hono();
  const svc = scoreSheetService;
  const bulk = bulkGradeImportService;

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
    const result = await svc.transferPoints(c.get("user").sub, body.sourceSheetId, body.targetSheetId, body.columnMapping, body.studentIds);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // Bulk grade import (named routes — must precede wildcard /:id)
  r.post("/bulk-grade-import/preview", authenticate, authorize("assistant"), async (c) => {
    let form: FormData;
    try { form = await c.req.formData(); } catch { return sendError(c, structuredError(MessageCode.INVALID_MULTIPART), 400); }
    const fileField = form.get("file");
    if (!fileField || typeof fileField === "string") return sendError(c, structuredError(MessageCode.FILE_FIELD_REQUIRED), 400);
    const file = fileField as File;
    checkUploadSize(c, file);
    checkUploadMime(file);

    const ctx = bulkGradeImportContextSchema.safeParse({
      sheetId: form.get("sheetId"),
      columnId: form.get("columnId"),
    });
    if (!ctx.success) return sendError(c, ctx.error.issues[0]?.message ?? "Neispravan zahtev", 400);

    const csv = await file.text();
    const result = await bulk.preview(c.get("user").sub, ctx.data.sheetId, ctx.data.columnId, csv);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/bulk-grade-import/commit", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, bulkGradeCommitSchema);
    const result = await bulk.commit(c.get("user").sub, body.sheetId, body.columnId, body.rows);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.put("/cells", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, setCellSchema);
    const result = await svc.setCellValue(c.get("user").sub, body.rowId, body.columnId, body.value ?? "");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.patch("/columns/:colId", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, updateColumnSchema);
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

  r.patch("/rows/:rowId", authenticate, authorize("assistant"), async (c) => {
    const { rowId } = parseParams(c, rowIdParamSchema);
    const body = await parseBody(c, updateRowSchema);
    const result = await svc.updateRowInfo(c.get("user").sub, rowId, body.studentName, body.indexNumber);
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
    const result = await svc.createSheet(c.get("user").sub, body.subjectId, body.name, body.academicYear);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/:id/rename", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, renameSheetSchema);
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.renameSheet(c.get("user").sub, id, body.name);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.post("/:id/restore-snapshot", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, restoreSnapshotSchema);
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
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.addColumn(c.get("user").sub, id, body.name, body.type, body.maxPoints ?? null, body.passThreshold ?? null, body.formula ?? null);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.post("/:id/columns/reorder", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, reorderColumnsSchema);
    const { id } = parseParams(c, sheetIdParamSchema);
    const result = await svc.reorderColumns(c.get("user").sub, id, body.orderedIds);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.post("/:id/rows", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, addRowSchema);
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
