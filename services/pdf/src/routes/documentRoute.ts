import { Hono } from "hono";
import type { Context } from "hono";
import { DocumentPdfBodySchema } from "../schemas/document.schema";
import { generateDocumentPdf } from "../generators/document.generator";
import { asciiFilename } from "../helpers/text";

export const documentRouter = new Hono();

documentRouter.post("/", async (c: Context) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = DocumentPdfBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const body = parsed.data;
  const pdf = generateDocumentPdf(body);
  const filename = asciiFilename(`${body.title || "dokument"}_${new Date().toISOString().slice(0, 10)}.pdf`);

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
