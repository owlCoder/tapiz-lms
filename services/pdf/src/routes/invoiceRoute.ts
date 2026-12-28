import { Hono } from "hono";
import type { Context } from "hono";
import { InvoiceBodySchema } from "../schemas/invoice.schema";
import { generateInvoicePdf } from "../generators/invoice.generator";
import { asciiFilename } from "../helpers/text";

export const invoiceRouter = new Hono();

// Faktura je finansijski dokument — endpoint je server-to-server (poziva ga
// rest-api billing servis), zato zaštićen x-api-secret-om.
invoiceRouter.post("/", async (c: Context) => {
  const secret = process.env.PDF_SERVICE_SECRET;
  const provided = c.req.header("x-api-secret");
  if (!secret || provided !== secret) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const raw = await c.req.json().catch(() => null);
  const parsed = InvoiceBodySchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);
  }

  const pdf = generateInvoicePdf(parsed.data);
  const filename = asciiFilename(`faktura-${parsed.data.number ?? "nacrt"}.pdf`);

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
