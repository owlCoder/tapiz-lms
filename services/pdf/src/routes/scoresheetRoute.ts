import { Hono } from "hono";
import type { Context } from "hono";
import { ScoresheetBodySchema } from "../schemas/scoresheet.schema";
import { calcStatistics } from "../services/scoresheet.service";
import { generateScoresheetPdf } from "../generators/scoresheet.generator";
import { asciiFilename } from "../helpers/text";

export const scoresheetRouter = new Hono();

scoresheetRouter.post("/", async (c: Context) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = ScoresheetBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const body        = parsed.data;
  const exportSet   = body.exportColumns?.length
    ? new Set(body.exportColumns.map(String))
    : null;
  const visibleCols = body.columns.filter(
    (col) => !col.isHidden && (exportSet === null || exportSet.has(String(col.id))),
  );
  const statistics  = calcStatistics(body.rows, visibleCols);

  const pdf      = generateScoresheetPdf(body, visibleCols, statistics);
  const filename = asciiFilename(
    `${body.name}_${body.academicYear ?? ""}.pdf`.replace(/[^a-z0-9_\- ]/gi, "_"),
  );

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
