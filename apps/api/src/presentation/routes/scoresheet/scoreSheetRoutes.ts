import { Hono } from "hono";
import type { IScoreSheetService } from "../../../Domain/services/scoresheet/IScoreSheetService";
import type { IBulkGradeImportService } from "../../../Domain/services/scoresheet/IBulkGradeImportService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { checkUploadMime, checkUploadSize } from "../../middleware/validate";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { bulkGradeImportContextSchema } from "../../schemas/scoresheet/scoreSheetSchemas";
import type { z } from "zod";
import {
  bulkGradeImportCommitContract,
  bulkGradeImportContractManifest,
  bulkGradeImportPreviewContract,
} from "../../contracts/scoresheet/bulkGradeImportContracts";
import {
  scoreSheetAddColumnContract,
  scoreSheetAddRowContract,
  scoreSheetChangesContract,
  scoreSheetContractManifest,
  scoreSheetCopyColumnsContract,
  scoreSheetCreateContract,
  scoreSheetDeleteColumnContract,
  scoreSheetDeleteRowContract,
  scoreSheetGetContract,
  scoreSheetImportStudentsContract,
  scoreSheetListContract,
  scoreSheetLockContract,
  scoreSheetRenameContract,
  scoreSheetReorderColumnsContract,
  scoreSheetSetCellContract,
  scoreSheetStudentSheetContract,
  scoreSheetStudentSubjectsContract,
  scoreSheetTransferContract,
  scoreSheetUnlockContract,
  scoreSheetUpdateColumnContract,
  scoreSheetUpdateRowContract,
  scoreSheetDistributionContract,
} from "../../contracts/scoresheet/scoreSheetContracts";
import {
  scoreColumnSchema, scoreRowSchema, scoreSheetCreatedSchema, scoreSheetListSchema, sheetFullViewSchema,
} from "../../contracts/scoresheet/scoreSheetResponses";

export function createScoreSheetRouter(
  scoreSheetService: IScoreSheetService,
  bulkGradeImportService: IBulkGradeImportService,
): Hono {
  const r = new Hono();
  const svc = scoreSheetService;
  const bulk = bulkGradeImportService;

  mountContractRouter(r, scoreSheetContractManifest, {
    scoreSheetStudentSubjects: async (c) => {
      const result = await svc.listSubjectsWithSheetsForStudent(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetStudentSubjectsContract, 200, result.value);
    },

    scoreSheetStudentSheet: async (c, { params }) => {
      const result = await svc.getSheetForStudent(c.get("user").sub, params.sheetId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetStudentSheetContract, 200, result.value);
    },

    scoreSheetList: async (c, { query }) => {
      const result = await svc.listBySubject(c.get("user").sub, query.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetListContract, 200, result.value as unknown as z.infer<typeof scoreSheetListSchema>);
    },

    scoreSheetChanges: async (c, { params, query }) => {
      const result = await svc.listChanges(c.get("user").sub, params.id, query.rowId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetChangesContract, 200, result.value);
    },

    scoreSheetTransfer: async (c, { body }) => {
      const result = await svc.transferPoints(c.get("user").sub, body.sourceSheetId, body.targetSheetId, body.columnMapping, body.studentIds);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetTransferContract, 200, result.value);
    },

    scoreSheetSetCell: async (c, { body }) => {
      const result = await svc.setCellValue(c.get("user").sub, body.rowId, body.columnId, body.value ?? "");
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetSetCellContract, 200, { ok: true });
    },

    scoreSheetUpdateColumn: async (c, { body, params }) => {
      // `releaseAt` crosses the wire as an ISO string; the column is a timestamptz. Only convert
      // when the key was actually sent, so an absent field stays absent (no accidental clear)
      // while an explicit `null` still clears the schedule.
      const { releaseAt, ...rest } = body;
      const result = await svc.updateColumn(c.get("user").sub, params.colId, {
        ...rest,
        ...(releaseAt !== undefined ? { releaseAt: releaseAt === null ? null : new Date(releaseAt) } : {}),
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetUpdateColumnContract, 200, { ok: true });
    },

    scoreSheetDeleteColumn: async (c, { params }) => {
      const result = await svc.deleteColumn(c.get("user").sub, params.colId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetDeleteColumnContract, 200, { ok: true });
    },

    scoreSheetDeleteRow: async (c, { params }) => {
      const result = await svc.deleteRow(c.get("user").sub, params.rowId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetDeleteRowContract, 200, { ok: true });
    },

    scoreSheetUpdateRow: async (c, { params, body }) => {
      const result = await svc.updateRowInfo(c.get("user").sub, params.rowId, body.studentName, body.indexNumber);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetUpdateRowContract, 200, { ok: true });
    },

    scoreSheetGet: async (c, { params }) => {
      const result = await svc.getSheet(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetGetContract, 200, result.value as unknown as z.infer<typeof sheetFullViewSchema>);
    },

    scoreSheetCreate: async (c, { body }) => {
      const result = await svc.createSheet(c.get("user").sub, body.subjectId, body.name, body.academicYear);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetCreateContract, 201, result.value as unknown as z.infer<typeof scoreSheetCreatedSchema>);
    },

    scoreSheetRename: async (c, { body, params }) => {
      const result = await svc.renameSheet(c.get("user").sub, params.id, body.name);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetRenameContract, 200, { ok: true });
    },

    scoreSheetDelete: async (c, { params }) => {
      void params;
      return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
    },

    scoreSheetAddColumn: async (c, { body, params }) => {
      const result = await svc.addColumn(c.get("user").sub, params.id, body.name, body.type, body.maxPoints ?? null, body.passThreshold ?? null, body.formula ?? null);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetAddColumnContract, 201, result.value as unknown as z.infer<typeof scoreColumnSchema>);
    },

    scoreSheetCopyColumns: async (c, { body, params }) => {
      const result = await svc.copyColumnsFromSheet(c.get("user").sub, params.id, body.sourceSheetId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetCopyColumnsContract, 200, result.value);
    },

    scoreSheetReorderColumns: async (c, { body, params }) => {
      const result = await svc.reorderColumns(c.get("user").sub, params.id, body.orderedIds);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetReorderColumnsContract, 200, { ok: true });
    },

    scoreSheetAddRow: async (c, { body, params }) => {
      const result = await svc.addRow(c.get("user").sub, params.id, body.studentId ?? null, body.studentName ?? null, body.indexNumber ?? null);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetAddRowContract, 201, result.value as unknown as z.infer<typeof scoreRowSchema>);
    },

    scoreSheetImportStudents: async (c, { params }) => {
      const result = await svc.importStudents(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetImportStudentsContract, 200, result.value);
    },

    scoreSheetLock: async (c, { params }) => {
      const result = await svc.lockSheet(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetLockContract, 200, { ok: true });
    },

    scoreSheetUnlock: async (c, { params }) => {
      const result = await svc.unlockSheet(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetUnlockContract, 200, { ok: true });
    },

    scoreSheetDistribution: async (c, { params, query }) => {
      const result = await svc.getDistribution(c.get("user").sub, params.id, query.columnId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoreSheetDistributionContract, 200, result.value);
    },
  });

  // Bulk grade import: manual multipart parsing (see contract doc comment for why this can't
  // use the generic `parseFormBody` path). Mounted on the same router instance as the manifest
  // above so the registered route set matches the original single-file layout 1:1.
  mountContractRouter(r, bulkGradeImportContractManifest, {
    bulkGradeImportPreview: async (c) => {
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
      return respond(c, bulkGradeImportPreviewContract, 200, result.value);
    },

    bulkGradeImportCommit: async (c, { body }) => {
      const result = await bulk.commit(c.get("user").sub, body.sheetId, body.columnId, body.rows);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, bulkGradeImportCommitContract, 200, result.value);
    },
  });

  return r;
}
