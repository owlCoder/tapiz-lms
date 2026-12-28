import { Hono } from "hono";
import type { Context } from "hono";
import { TranscriptBodySchema } from "../schemas/transcript.schema";
import { generateTranscriptPdf } from "../generators/transcript.generator";
import { asciiFilename } from "../helpers/text";

export const transcriptRouter = new Hono();

// Server-to-server only (apps/api builds the rows from stored records): a browser must not be able
// to decide what a certificate says.
transcriptRouter.post("/", async (c: Context) => {
  const secret = process.env.PDF_SERVICE_SECRET;
  if (!secret || c.req.header("x-api-secret") !== secret) return c.json({ error: "Unauthorized" }, 401);
  const parsed = TranscriptBodySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const body = parsed.data;
  const pdf      = generateTranscriptPdf(body);
  const filename = asciiFilename(
    `uverenje_${body.student.name.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.pdf`,
  );

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
