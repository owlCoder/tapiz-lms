import { Hono } from "hono";
import type { IMaterialService } from "@Domain/services/material/IMaterialService";
import type { IMaterialPublicTokenService } from "@Domain/services/material/IMaterialPublicTokenService";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { requireFeature } from "@Presentation/middleware/planGuard";
import { sendError } from "@Presentation/middleware/errorHandler";
import { intParam } from "@Presentation/middleware/params";

export function createPublicMaterialRouter(tokenService: IMaterialPublicTokenService): Hono {
  const r = new Hono();

  r.get("/:token", async (c) => {
    const result = await tokenService.getPublicMaterial(c.req.param("token"));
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
    const subjectId = intParam(c.req.param("subjectId"));
    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);

    const result = await materialService.getBySubjectGrouped(subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── GET /subject/:subjectId — lista materijala (paginated) ─────────────────
  r.get("/subject/:subjectId", authenticate, async (c) => {
    const subjectId = intParam(c.req.param("subjectId"));
    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);

    const page  = Math.max(1, parseInt(c.req.query("page")  ?? "1",  10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(c.req.query("limit") ?? "10", 10) || 10));

    const result = await materialService.getBySubject(subjectId, page, limit);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── GET /attachments/:attachmentId/download — download URL ─────────────────
  r.get("/attachments/:attachmentId/download", authenticate, async (c) => {
    const attachmentId = intParam(c.req.param("attachmentId"));
    if (isNaN(attachmentId)) return sendError(c, "Neispravan ID", 400);

    const result = await materialService.getAttachmentDownloadUrl(attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ url: result.value });
  });

  // ── GET /:id — detalji materijala ──────────────────────────────────────────
  r.get("/:id", authenticate, async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);

    const result = await materialService.getById(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── POST /subject/:subjectId — kreiraj materijal (asistent) ───────────────
  r.post("/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("materials"), async (c) => {
    const subjectId = intParam(c.req.param("subjectId"));
    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);

    let body: { title?: string; description?: string; folder?: string };
    try {
      body = await c.req.json();
    } catch {
      return sendError(c, "Neispravan JSON", 400);
    }

    if (!body.title?.trim()) return sendError(c, "Naslov je obavezan", 400);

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
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);

    let body: { title?: string; description?: string; folder?: string };
    try {
      body = await c.req.json();
    } catch {
      return sendError(c, "Neispravan JSON", 400);
    }

    const result = await materialService.update(c.get("user").sub, id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── POST /reorder — promeni redosled materijala unutar foldera (asistent) ──
  r.post("/reorder", authenticate, authorize("assistant"), async (c) => {
    let body: { orderedIds?: unknown };
    try {
      body = await c.req.json();
    } catch {
      return sendError(c, "Neispravan JSON", 400);
    }

    if (!Array.isArray(body.orderedIds) || body.orderedIds.some(id => typeof id !== "number")) {
      return sendError(c, "orderedIds mora biti niz brojeva", 400);
    }

    const result = await materialService.reorderInFolder(c.get("user").sub, body.orderedIds as number[]);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Redosled ažuriran" });
  });

  // ── DELETE /:id — obriši materijal (asistent) ─────────────────────────────
  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);

    const result = await materialService.delete(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Materijal obrisan" });
  });

  // ── POST /:id/attachments — upload fajla (asistent, multipart) ────────────
  r.post("/:id/attachments", authenticate, authorize("assistant"), async (c) => {
    const materialId = intParam(c.req.param("id"));
    if (isNaN(materialId)) return sendError(c, "id mora biti broj", 400);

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
    const materialId   = intParam(c.req.param("id"));
    const attachmentId = intParam(c.req.param("attachmentId"));
    if (isNaN(materialId) || isNaN(attachmentId)) return sendError(c, "Neispravan ID", 400);

    const result = await materialService.deleteAttachment(c.get("user").sub, materialId, attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fajl obrisan" });
  });

  // ── Public token routes ───────────────────────────────────────────────────────

  r.post("/:id/public-token", authenticate, authorize("assistant"), async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);
    const body = await c.req.json().catch(() => ({})) as { expiresAt?: string | null };
    const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
    const result = await tokenService.createToken(c.get("user").sub, id, expiresAt);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.get("/:id/public-token", authenticate, authorize("assistant"), async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);
    const result = await tokenService.getToken(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id/public-token", authenticate, authorize("assistant"), async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);
    const result = await tokenService.revokeToken(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Token opozvan" });
  });

  return r;
}
