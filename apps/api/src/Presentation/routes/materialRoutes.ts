import { Hono } from "hono";
import type { IMaterialService } from "../../Domain/services/material/IMaterialService";
import type { IMaterialPublicTokenService } from "../../Domain/services/material/IMaterialPublicTokenService";
import { authenticate, authorize } from "../middleware/auth";
import { requireFeature } from "../middleware/planGuard";
import { sendError } from "../middleware/errorHandler";
import { parseBody, parseParams, parseQuery } from "../middleware/validate";
import {
  attachmentIdParamSchema,
  createMaterialBodySchema,
  createMaterialPublicTokenBodySchema,
  materialAttachmentParamsSchema,
  materialIdParamSchema,
  materialListQuerySchema,
  materialPublicTokenParamSchema,
  reorderMaterialsBodySchema,
  subjectIdParamSchema,
  updateMaterialBodySchema,
} from "../schemas/materialSchemas";

export function createPublicMaterialRouter(tokenService: IMaterialPublicTokenService): Hono {
  const r = new Hono();

  r.get("/:token", async (c) => {
    const { token } = parseParams(c, materialPublicTokenParamSchema);
    const result = await tokenService.getPublicMaterial(token);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}

export function createMaterialRouter(materialService: IMaterialService, tokenService: IMaterialPublicTokenService): Hono {
  const r = new Hono();

  // ── GET /subject/:subjectId/grouped — sve grupe za predmet (po folderima) ─────
  // Dostupno i asistentima i studentima
  r.get("/subject/:subjectId/grouped", authenticate, async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);

    const result = await materialService.getBySubjectGrouped(subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── GET /subject/:subjectId — lista materijala (paginated) ─────────────────
  r.get("/subject/:subjectId", authenticate, async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const { page, limit } = parseQuery(c, materialListQuerySchema);

    const result = await materialService.getBySubject(subjectId, page, limit);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── GET /attachments/:attachmentId/download — download URL ─────────────────
  r.get("/attachments/:attachmentId/download", authenticate, async (c) => {
    const { attachmentId } = parseParams(c, attachmentIdParamSchema);

    const result = await materialService.getAttachmentDownloadUrl(attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ url: result.value });
  });

  // ── GET /:id — detalji materijala ──────────────────────────────────────────
  r.get("/:id", authenticate, async (c) => {
    const { id } = parseParams(c, materialIdParamSchema);

    const result = await materialService.getById(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── POST /subject/:subjectId — kreiraj materijal (asistent) ───────────────
  r.post("/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("materials"), async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const body = await parseBody(c, createMaterialBodySchema);

    const result = await materialService.create(c.get("user").sub, subjectId, {
      title:       body.title,
      description: body.description ?? "",
      folder:      body.folder ?? "",
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // ── PATCH /:id — izmeni materijal (asistent) ───────────────────────────────
  r.patch("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, materialIdParamSchema);
    const body = await parseBody(c, updateMaterialBodySchema);

    const result = await materialService.update(c.get("user").sub, id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── POST /reorder — promeni redosled materijala unutar foldera (asistent) ──
  r.post("/reorder", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, reorderMaterialsBodySchema);

    const result = await materialService.reorderInFolder(c.get("user").sub, body.orderedIds);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Redosled ažuriran" });
  });

  // ── DELETE /:id — obriši materijal (asistent) ─────────────────────────────
  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, materialIdParamSchema);

    const result = await materialService.delete(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Materijal obrisan" });
  });

  // ── POST /:id/attachments — upload fajla (asistent, multipart) ────────────
  r.post("/:id/attachments", authenticate, authorize("assistant"), async (c) => {
    const { id: materialId } = parseParams(c, materialIdParamSchema);

    let form: FormData;
    try {
      form = await c.req.formData();
    } catch {
      return sendError(c, "Neispravan multipart/form-data zahtev", 400);
    }

    const fileField = form.get("file");
    if (!fileField || typeof fileField === "string") {
      return sendError(c, "Polje 'file' je obavezno", 400);
    }

    const file     = fileField as File;
    const mimeType = file.type || "application/octet-stream";
    const buffer   = Buffer.from(await file.arrayBuffer());

    const result = await materialService.uploadAttachment(
      c.get("user").sub, materialId, file.name, mimeType, buffer,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // ── DELETE /:id/attachments/:attachmentId — obriši fajl (asistent) ────────
  r.delete("/:id/attachments/:attachmentId", authenticate, authorize("assistant"), async (c) => {
    const { id: materialId, attachmentId } = parseParams(c, materialAttachmentParamsSchema);

    const result = await materialService.deleteAttachment(c.get("user").sub, materialId, attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fajl obrisan" });
  });

  // ── Public token routes ───────────────────────────────────────────────────────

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
