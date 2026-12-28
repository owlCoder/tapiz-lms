import { Hono } from "hono";
import type { Context } from "hono";
import { StatsBodySchema } from "../schemas/stats.schema";
import { computeAttendanceSummary } from "../services/stats.service";
import { generateStatsPdf } from "../generators/stats.generator";
import { asciiFilename } from "../helpers/text";

export const statsRouter = new Hono();

statsRouter.post("/", async (c: Context) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = StatsBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const body     = parsed.data;
  const summary  = computeAttendanceSummary(body);
  const pdf      = generateStatsPdf(body, summary);
  const filename = asciiFilename(
    `statistike_${body.subject.code}_${new Date().toISOString().slice(0, 10)}.pdf`,
  );

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
