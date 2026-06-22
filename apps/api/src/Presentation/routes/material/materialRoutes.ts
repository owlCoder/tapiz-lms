import { Hono } from "hono";
import type { IMaterialService } from "../../../Domain/services/material/IMaterialService";
import type { IMaterialPublicTokenService } from "../../../Domain/services/material/IMaterialPublicTokenService";
import { authenticate, authorize } from "../../middleware/auth";
import { requireFeature } from "../../middleware/planGuard";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams, parseQuery, checkUploadSize, checkUploadMime } from "../../middleware/validate";
import {
  attachmentIdParamSchema,
  createMaterialBodySchema,
  createMaterialPublicTokenBodySchema,
  materialAttachmentParamsSchema,
  materialIdParamSchema,
  materialListQuerySchema,
  reorderMaterialsBodySchema,
  scheduleMaterialBodySchema,
  subjectIdParamSchema,
  updateMaterialBodySchema,
} from "../../schemas/materialSchemas";

function isStudentVisibleMaterial(publishAt: Date | null, expiresAt: Date | null): boolean {
  const now = new Date();
  return (!publishAt || publishAt <= now) && (!expiresAt || expiresAt > now);
}

export function createMaterialRouter(materialService: IMaterialService, tokenService: IMaterialPublicTokenService): Hono {
  const r = new Hono();

  r.get("/subject/:subjectId/grouped", authenticate, async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const result = await materialService.getBySubjectGrouped(subjectId, c.get("user").role === "student");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/subject/:subjectId", authenticate, async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const { page, limit } = parseQuery(c, materialListQuerySchema);
    const result = await materialService.getBySubject(subjectId, page, limit, c.get("user").role === "student");
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/attachments/:attachmentId/download", authenticate, async (c) => {
    const { attachmentId } = parseParams(c, attachmentIdParamSchema);
    const result = await materialService.getAttachmentDownloadUrl(attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ url: result.value });
  });

  r.get("/:id", authenticate, async (c) => {
    const { id } = parseParams(c, materialIdParamSchema);
    const result = await materialService.getById(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (
      c.get("user").role === "student" &&
      !isStudentVisibleMaterial(result.value.publishAt, result.value.expiresAt)
    ) {
      return sendError(c, structuredError(MessageCode.MATERIAL_NOT_FOUND), 404);
    }
    return c.json(result.value);
  });

  r.post("/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("materials"), async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const body = await parseBody(c, createMaterialBodySchema);
    const result = await materialService.create(c.get("user").sub, subjectId, {
      title:           body.title,
      description:     body.description ?? "",
      folder:          body.folder ?? "",
      publishAt:       body.publishAt != null ? new Date(body.publishAt) : null,
      expiresAt:       body.expiresAt != null ? new Date(body.expiresAt) : null,
      notifyOnPublish: body.notifyOnPublish ?? false,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, materialIdParamSchema);
    const body = await parseBody(c, updateMaterialBodySchema);
    const result = await materialService.update(c.get("user").sub, id, {
      ...body,
      publishAt: body.publishAt != null ? new Date(body.publishAt) : (body.publishAt === null ? null : undefined),
      expiresAt: body.expiresAt != null ? new Date(body.expiresAt) : (body.expiresAt === null ? null : undefined),
      lockAfter: body.lockAfter != null ? new Date(body.lockAfter) : (body.lockAfter === null ? null : undefined),
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/reorder", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, reorderMaterialsBodySchema);
    const result = await materialService.reorderInFolder(c.get("user").sub, body.orderedIds);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Redosled ažuriran" });
  });

  r.patch("/:id/schedule", authenticate, authorize("assistant"), requireFeature("materials"), async (c) => {
    const { id } = parseParams(c, materialIdParamSchema);
    const body = await parseBody(c, scheduleMaterialBodySchema);
    const result = await materialService.schedule(
      c.get("user").sub, id,
      body.publishAt ? new Date(body.publishAt) : null,
      body.notifyOnPublish ?? false,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, materialIdParamSchema);
    const result = await materialService.delete(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Materijal obrisan" });
  });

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

  r.delete("/:id/attachments/:attachmentId", authenticate, authorize("assistant"), async (c) => {
    const { id: materialId, attachmentId } = parseParams(c, materialAttachmentParamsSchema);
    const result = await materialService.deleteAttachment(c.get("user").sub, materialId, attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fajl obrisan" });
  });

  r.post("/:id/public-token", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, materialIdParamSchema);
    const body = await parseBody(c, createMaterialPublicTokenBodySchema);
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
    const result = await tokenService.createToken(c.get("user").sub, id, expiresAt);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.get("/:id/public-token", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, materialIdParamSchema);
    const result = await tokenService.getToken(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id/public-token", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, materialIdParamSchema);
    const result = await tokenService.revokeToken(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Token opozvan" });
  });

  return r;
}
