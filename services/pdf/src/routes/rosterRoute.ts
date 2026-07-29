import { Hono } from "hono";
import type { Context } from "hono";
import { RosterBodySchema } from "../schemas/roster.schema";
import { generateRosterPdf } from "../generators/roster.generator";
import { asciiFilename } from "../helpers/text";

export const rosterRouter = new Hono();

// Browser-called from apps/web (like the other export routes), so no `x-api-secret`:
// the caller is the signed-in user's own session, not apps/api. See pdf/CLAUDE.md.
rosterRouter.post("/", async (c: Context) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = RosterBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const body = parsed.data;
  const pdf = generateRosterPdf(body);
  const sessionPart = body.session?.sessionNumber != null ? `_T${body.session.sessionNumber}` : "";
  const filename = asciiFilename(
    `lista_prisustva_${body.subject.code}${sessionPart}_${new Date().toISOString().slice(0, 10)}.pdf`,
  );

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
