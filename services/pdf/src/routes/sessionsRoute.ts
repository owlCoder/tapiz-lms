import { Hono } from "hono";
import type { Context } from "hono";
import { SessionsBodySchema } from "../schemas/sessions.schema";
import { computeSessionStats } from "../services/sessions.service";
import { generateSessionsPdf } from "../generators/sessions.generator";
import { asciiFilename } from "../helpers/text";

export const sessionsRouter = new Hono();

sessionsRouter.post("/", async (c: Context) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = SessionsBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const body  = parsed.data;
  const stats = computeSessionStats(body.sessions);
  const pdf   = generateSessionsPdf(body, stats);

  const slug     = asciiFilename(body.subjectName).toLowerCase().replace(/\s+/g, "_");
  const filename = `termini_${slug}_${new Date().toISOString().slice(0, 10)}.pdf`;

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
