import { Hono } from "hono";
import type { Context } from "hono";
import { ScoreSheetBodySchema } from "../schemas/scoresheet.schema";
import { calculateStatistics } from "../services/scoresheet.service";
import { generateScoresheetExcel } from "../generators/scoresheet.generator";

export const scoresheetRouter = new Hono();

scoresheetRouter.post("/", async (c: Context) => {
  const raw    = await c.req.json().catch(() => null);
  const parsed = ScoreSheetBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const { sheetName, subjectName, academicYear, columns, rows } = parsed.data;
  const visibleCols = columns.filter(col => !col.isHidden);
  const statistics  = calculateStatistics(rows, visibleCols);
  const buffer      = await generateScoresheetExcel(sheetName, subjectName, academicYear, visibleCols, statistics, rows);

  const safeName = (sheetName ?? "tabela").replace(/[^a-z0-9_\- ]/gi, "_");

  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type":        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${encodeURIComponent(safeName)}.xlsx"`,
    },
  });
});
