import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import { sendError } from "../../middleware/errorHandler";
import type { IInvoiceService } from "../../../Domain/services/billing/IInvoiceService";
import {
  createInvoiceDraftSchema, invoiceIdParamSchema, invoiceListQuerySchema,
  markInvoicePaidSchema, voidInvoiceSchema,
} from "../../schemas/billingSchemas";

export function createBillingRouter(invoiceService: IInvoiceService): Hono {
  const r = new Hono();
  r.use("*", authenticate);
  r.use("*", authorize("super_admin"));

  r.get("/", async (c) => {
    const query = parseQuery(c, invoiceListQuerySchema);
    const result = await invoiceService.listInvoices(query);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/", async (c) => {
    const body = await parseBody(c, createInvoiceDraftSchema);
    const result = await invoiceService.createDraft(body, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.get("/:id", async (c) => {
    const { id } = parseParams(c, invoiceIdParamSchema);
    const result = await invoiceService.getInvoice(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.put("/:id", async (c) => {
    const { id } = parseParams(c, invoiceIdParamSchema);
    const body = await parseBody(c, createInvoiceDraftSchema);
    const result = await invoiceService.updateDraft(id, body, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/issue", async (c) => {
    const { id } = parseParams(c, invoiceIdParamSchema);
    const result = await invoiceService.issueInvoice(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/mark-paid", async (c) => {
    const { id } = parseParams(c, invoiceIdParamSchema);
    const body = await parseBody(c, markInvoicePaidSchema);
    const result = await invoiceService.markPaid(id, body, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/void", async (c) => {
    const { id } = parseParams(c, invoiceIdParamSchema);
    const body = await parseBody(c, voidInvoiceSchema);
    const result = await invoiceService.voidInvoice(id, body, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/regenerate-pdf", async (c) => {
    const { id } = parseParams(c, invoiceIdParamSchema);
    const result = await invoiceService.regeneratePdf(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // Stream sačuvanog PDF-a (bez re-rendera — nepromenljiv dokument).
  r.get("/:id/pdf", async (c) => {
    const { id } = parseParams(c, invoiceIdParamSchema);
    const result = await invoiceService.getPdfForDownload(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    const { body, contentType } = result.value;
    return new Response(body as unknown as BodyInit, {
      headers: {
        "Content-Type": contentType ?? "application/pdf",
        "Content-Disposition": `attachment; filename="faktura-${id}.pdf"`,
        "Cache-Control": "private, no-store",
      },
    });
  });

  return r;
}
