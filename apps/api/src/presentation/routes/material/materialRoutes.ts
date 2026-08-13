import { Hono } from "hono";
import type { IMaterialService } from "../../../Domain/services/material/IMaterialService";
import type { IMaterialPublicTokenService } from "../../../Domain/services/material/IMaterialPublicTokenService";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { checkUploadSize, checkUploadMime, parseParams } from "../../middleware/validate";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import type { IMaterialArchiveService } from "../../../Domain/services/material/IMaterialArchiveService";
import {
  materialContractManifest,
  materialCreateContract,
  materialDownloadArchiveContract,
  materialCreatePublicTokenContract,
  materialDeleteAttachmentContract,
  materialDeleteContract,
  materialGetAttachmentDownloadUrlContract,
  materialGetByIdContract,
  materialGetBySubjectContract,
  materialGetBySubjectGroupedContract,
  materialGetPublicTokenContract,
  materialReorderContract,
  materialRevokePublicTokenContract,
  materialScheduleContract,
  materialUpdateContract,
} from "../../contracts/material/materialContracts";
import { materialIdParamSchema } from "../../schemas/material/materialSchemas";

function isStudentVisibleMaterial(publishAt: Date | null, expiresAt: Date | null): boolean {
  const now = new Date();
  return (!publishAt || publishAt <= now) && (!expiresAt || expiresAt > now);
}

export function createMaterialRouter(
  materialService: IMaterialService,
  tokenService: IMaterialPublicTokenService,
  archiveService: IMaterialArchiveService,
): Hono {
  const r = new Hono();

  mountContractRouter(r, materialContractManifest, {
    materialDownloadArchive: async (c, { params }) => {
      const user = c.get("user");
      const result = await archiveService.buildSubjectArchive(params.subjectId, { id: user.sub, role: user.role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      const zip = result.value.zip;
      return respond(c, materialDownloadArchiveContract, 200, {
        body: zip.buffer.slice(zip.byteOffset, zip.byteOffset + zip.byteLength) as ArrayBuffer,
        contentType: "application/zip",
        contentDisposition: `attachment; filename="${result.value.fileName}"`,
        contentLength: String(result.value.zip.byteLength),
      });
    },

    materialGetBySubjectGrouped: async (c, { params }) => {
      const user = c.get("user");
      const result = await materialService.getBySubjectGrouped(
        params.subjectId,
        { id: user.sub, role: user.role },
        user.role === "student",
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialGetBySubjectGroupedContract, 200, result.value);
    },

    materialGetBySubject: async (c, { params, query }) => {
      const user = c.get("user");
      const result = await materialService.getBySubject(
        params.subjectId,
        { id: user.sub, role: user.role },
        query.page,
        query.limit,
        user.role === "student",
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialGetBySubjectContract, 200, result.value);
    },

    materialGetAttachmentDownloadUrl: async (c, { params }) => {
      const user = c.get("user");
      const result = await materialService.getAttachmentDownloadUrl(params.attachmentId, { id: user.sub, role: user.role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialGetAttachmentDownloadUrlContract, 200, { url: result.value });
    },

    materialGetById: async (c, { params }) => {
      const user = c.get("user");
      const result = await materialService.getById(params.id, { id: user.sub, role: user.role });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (
        c.get("user").role === "student" &&
        !isStudentVisibleMaterial(result.value.publishAt, result.value.expiresAt)
      ) {
        return sendError(c, structuredError(MessageCode.MATERIAL_NOT_FOUND), 404);
      }
      return respond(c, materialGetByIdContract, 200, result.value);
    },

    materialCreate: async (c, { params, body }) => {
      const result = await materialService.create(c.get("user").sub, params.subjectId, {
        title:           body.title,
        description:     body.description ?? "",
        folder:          body.folder ?? "",
        publishAt:       body.publishAt != null ? new Date(body.publishAt) : null,
        expiresAt:       body.expiresAt != null ? new Date(body.expiresAt) : null,
        notifyOnPublish: body.notifyOnPublish ?? false,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialCreateContract, 201, result.value);
    },

    materialUpdate: async (c, { params, body }) => {
      const result = await materialService.update(c.get("user").sub, params.id, {
        ...body,
        publishAt: body.publishAt != null ? new Date(body.publishAt) : (body.publishAt === null ? null : undefined),
        expiresAt: body.expiresAt != null ? new Date(body.expiresAt) : (body.expiresAt === null ? null : undefined),
        lockAfter: body.lockAfter != null ? new Date(body.lockAfter) : (body.lockAfter === null ? null : undefined),
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialUpdateContract, 200, result.value);
    },

    materialReorder: async (c, { body }) => {
      const result = await materialService.reorderInFolder(c.get("user").sub, body.orderedIds);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialReorderContract, 200, { message: "Redosled ažuriran" });
    },

    materialSchedule: async (c, { params, body }) => {
      const result = await materialService.schedule(
        c.get("user").sub, params.id,
        body.publishAt ? new Date(body.publishAt) : null,
        body.notifyOnPublish ?? false,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialScheduleContract, 200, result.value);
    },

    materialDelete: async (c, { params }) => {
      const result = await materialService.delete(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialDeleteContract, 200, { message: "Materijal obrisan" });
    },

    materialDeleteAttachment: async (c, { params }) => {
      const result = await materialService.deleteAttachment(c.get("user").sub, params.id, params.attachmentId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialDeleteAttachmentContract, 200, { message: "Fajl obrisan" });
    },

    materialCreatePublicToken: async (c, { params, body }) => {
      const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
      const result = await tokenService.createToken(c.get("user").sub, params.id, expiresAt);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialCreatePublicTokenContract, 201, result.value);
    },

    materialGetPublicToken: async (c, { params }) => {
      const result = await tokenService.getToken(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialGetPublicTokenContract, 200, result.value);
    },

    materialRevokePublicToken: async (c, { params }) => {
      const result = await tokenService.revokeToken(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, materialRevokePublicTokenContract, 200, { message: "Token opozvan" });
    },
  });

  // BLOCKED from contract migration — true multipart file upload with manual size/MIME gating
  // (`checkUploadSize` must run before `arrayBuffer()` to avoid buffering oversized payloads,
  // and `checkUploadMime` needs the raw `File`/`File.type`, neither of which `parseFormBody`
  // (Hono's generic `c.req.parseBody()` + Zod) exposes). No existing migrated domain has a
  // precedent for this shape — see report for detail. Left on the legacy Hono router, 1:1
  // behavior-preserved, mounted directly (not through `mountContractRouter`).
  r.post("/:id/attachments", authenticate, authorize("assistant"), async (c) => {
    const { id: materialId } = parseParams(c, materialIdParamSchema);
    let form: FormData;
    try { form = await c.req.formData(); } catch { return sendError(c, structuredError(MessageCode.INVALID_MULTIPART), 400); }
    const fileField = form.get("file");
    if (!fileField || typeof fileField === "string") return sendError(c, structuredError(MessageCode.FILE_FIELD_REQUIRED), 400);
    const file     = fileField as File;
    checkUploadSize(c, file);
    checkUploadMime(file);
    const mimeType = file.type || "application/octet-stream";
    const buffer   = Buffer.from(await file.arrayBuffer());
    const result = await materialService.uploadAttachment(c.get("user").sub, materialId, file.name, mimeType, buffer);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  return r;
}
