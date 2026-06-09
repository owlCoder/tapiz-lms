import { Hono } from "hono";
import type { IDocumentService } from "../../../Domain/services/documents/IDocumentService";
import { authenticate, authorize } from "../../middleware/auth";
import { requireFeature } from "../../middleware/planGuard";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams } from "../../middleware/validate";
import {
  acquireLeaseSchema,
  createDocumentSchema,
  documentIdParamSchema,
  documentShareParamSchema,
  duplicateDocumentSchema,
  exportDocumentPdfSchema,
  moveDocumentSchema,
  refreshLeaseSchema,
  releaseLeaseSchema,
  shareDocumentSchema,
  subjectIdParamSchema,
  updateDocumentSchema,
} from "../../schemas/documentSchemas";

export function createDocumentRouter(documentService: IDocumentService): Hono {
  const r = new Hono();

  r.use("*", authenticate, authorize("assistant"), requireFeature("documents"));

  // --- shared badge (static paths before :id) ---
  r.get("/shared/unseen-count", async (c) => {
    const result = await documentService.countUnseenShares(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/shared/seen", async (c) => {
    const result = await documentService.markSharesSeen(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.get("/subject/:subjectId/tree", async (c) => {
    const { subjectId } = parseParams(c, subjectIdParamSchema);
    const result = await documentService.getTree(subjectId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/", async (c) => {
    const body = await parseBody(c, createDocumentSchema);
    const result = await documentService.create(c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.get("/:id", async (c) => {
    const { id } = parseParams(c, documentIdParamSchema);
    const result = await documentService.getById(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/:id", async (c) => {
    const { id } = parseParams(c, documentIdParamSchema);
    const body = await parseBody(c, updateDocumentSchema);
    const result = await documentService.update(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id", async (c) => {
    const { id } = parseParams(c, documentIdParamSchema);
    const result = await documentService.delete(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.post("/:id/duplicate", async (c) => {
    const { id } = parseParams(c, documentIdParamSchema);
    const body = await parseBody(c, duplicateDocumentSchema);
    const result = await documentService.duplicate(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.post("/:id/move", async (c) => {
    const { id } = parseParams(c, documentIdParamSchema);
    const body = await parseBody(c, moveDocumentSchema);
    const result = await documentService.move(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/export/pdf", async (c) => {
    const body = await parseBody(c, exportDocumentPdfSchema);
    const pdfServiceUrl = process.env.PDF_SERVICE_URL;
    if (!pdfServiceUrl) return c.json({ error: "PDF servis nije konfigurisan" }, 503);

    const upstream = await fetch(`${pdfServiceUrl.replace(/\/$/, "")}/api/pdf/document`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }).catch(() => null);

    if (!upstream) return c.json({ error: "PDF servis nije dostupan" }, 503);
    if (!upstream.ok) {
      const details = await upstream.text().catch(() => "");
      return new Response(JSON.stringify({ error: details || "Greška pri generisanju PDF dokumenta" }), {
        status: upstream.status,
        headers: { "Content-Type": "application/json" },
      });
    }

    const pdf = await upstream.arrayBuffer();
    const contentDisposition = upstream.headers.get("content-disposition")
      ?? `attachment; filename="${body.title}.pdf"`;

    return new Response(pdf, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": contentDisposition,
      },
    });
  });

  // --- lease ---
  r.post("/:id/lease", async (c) => {
    const { id } = parseParams(c, documentIdParamSchema);
    const body = await parseBody(c, acquireLeaseSchema);
    const result = await documentService.acquireLease(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.patch("/:id/lease", async (c) => {
    const { id } = parseParams(c, documentIdParamSchema);
    const body = await parseBody(c, refreshLeaseSchema);
    const result = await documentService.refreshLease(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id/lease", async (c) => {
    const { id } = parseParams(c, documentIdParamSchema);
    const body = await parseBody(c, releaseLeaseSchema);
    const result = await documentService.releaseLease(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  // --- shares ---
  r.get("/:id/shares", async (c) => {
    const { id } = parseParams(c, documentIdParamSchema);
    const result = await documentService.getShares(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/shares", async (c) => {
    const { id } = parseParams(c, documentIdParamSchema);
    const body = await parseBody(c, shareDocumentSchema);
    const result = await documentService.share(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true }, 201);
  });

  r.delete("/:id/shares/:assistantId", async (c) => {
    const { id, assistantId } = parseParams(c, documentShareParamSchema);
    const result = await documentService.unshare(id, c.get("user").sub, assistantId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  return r;
}
