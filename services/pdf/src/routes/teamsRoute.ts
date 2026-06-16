import { Hono } from "hono";
import type { Context } from "hono";
import { TeamsPdfBodySchema } from "../schemas/teams.schema";
import { generateTeamsPdf } from "../generators/teams.generator";
import { asciiFilename } from "../helpers/text";

export const teamsRouter = new Hono();

teamsRouter.post("/", async (c: Context) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = TeamsPdfBodySchema.safeParse(raw);
  if (!parsed.success) {
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);
  }

  const body = parsed.data;
  const pdf = generateTeamsPdf(body);
  const filename = asciiFilename(`${body.subjectName}_${body.academicYear}_timovi.pdf`);

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
