import { Hono } from "hono";
import type { IPostService } from "@Domain/services/post/IPostService";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { requireFeature } from "@Presentation/middleware/planGuard";
import { sendError } from "@Presentation/middleware/errorHandler";
import { intParam } from "@Presentation/middleware/params";

export function createPostRouter(postService: IPostService): Hono {
  const r = new Hono();

  // ── GET /subject/:subjectId — list posts for a subject (paginated) ──────────
  // Assistants see all posts; students see only published ones
  r.get("/subject/:subjectId", authenticate, async (c) => {
    const subjectId    = intParam(c.req.param("subjectId"));
    const user         = c.get("user");
    const publishedOnly = user.role === "student";

    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);

    const page  = Math.max(1, parseInt(c.req.query("page")  ?? "1",  10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(c.req.query("limit") ?? "10", 10) || 10));

    const result = await postService.getBySubject(subjectId, publishedOnly, page, limit);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── GET /attachments/:attachmentId/download — get download URL ──────────────
  r.get("/attachments/:attachmentId/download", authenticate, async (c) => {
    const attachmentId = intParam(c.req.param("attachmentId"));
    if (isNaN(attachmentId)) return sendError(c, "Neispravan ID", 400);

    const result = await postService.getAttachmentDownloadUrl(attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ url: result.value });
  });

  // ── GET /:id — get single post detail ───────────────────────────────────────
  r.get("/:id", authenticate, async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);

    const result = await postService.getById(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);

    // Students can only see published posts
    if (c.get("user").role === "student" && !result.value.isPublished) {
      return sendError(c, "Objava nije pronađena", 404);
    }

    return c.json(result.value);
  });

  // ── POST /subject/:subjectId — create post (assistant only) ─────────────────
  r.post("/subject/:subjectId", authenticate, authorize("assistant"), requireFeature("posts"), async (c) => {
    const subjectId = intParam(c.req.param("subjectId"));
    if (isNaN(subjectId)) return sendError(c, "subjectId mora biti broj", 400);

    let body: { title?: string; content?: string; isPublished?: boolean };
    try {
      body = await c.req.json();
    } catch {
      return sendError(c, "Neispravan JSON", 400);
    }

    if (!body.title?.trim())   return sendError(c, "Naslov je obavezan", 400);
    if (!body.content?.trim()) return sendError(c, "Sadržaj je obavezan", 400);

    const result = await postService.create(c.get("user").sub, subjectId, {
      title:       body.title,
      content:     body.content,
      isPublished: body.isPublished ?? false,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // ── PATCH /:id — update post (assistant only) ────────────────────────────────
  r.patch("/:id", authenticate, authorize("assistant"), async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);

    let body: { title?: string; content?: string; isPublished?: boolean };
    try {
      body = await c.req.json();
    } catch {
      return sendError(c, "Neispravan JSON", 400);
    }

    const result = await postService.update(c.get("user").sub, id, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // ── DELETE /:id — delete post (assistant only) ───────────────────────────────
  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const id = intParam(c.req.param("id"));
    if (isNaN(id)) return sendError(c, "id mora biti broj", 400);

    const result = await postService.delete(c.get("user").sub, id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Objava obrisana" });
  });

  // ── POST /:id/attachments — upload file (assistant only, multipart) ──────────
  r.post("/:id/attachments", authenticate, authorize("assistant"), async (c) => {
    const postId = intParam(c.req.param("id"));
    if (isNaN(postId)) return sendError(c, "id mora biti broj", 400);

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

    const result = await postService.uploadAttachment(
      c.get("user").sub, postId, file.name, mimeType, buffer,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // ── DELETE /:id/attachments/:attachmentId — delete file (assistant only) ─────
  r.delete("/:id/attachments/:attachmentId", authenticate, authorize("assistant"), async (c) => {
    const postId       = intParam(c.req.param("id"));
    const attachmentId = intParam(c.req.param("attachmentId"));
    if (isNaN(postId) || isNaN(attachmentId)) return sendError(c, "Neispravan ID", 400);

    const result = await postService.deleteAttachment(c.get("user").sub, postId, attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Fajl obrisan" });
  });

  return r;
}
