import { Hono } from "hono";
import type { Context } from "hono";
import { AttendancesBodySchema } from "../schemas/attendances.schema";
import { computeAttendanceStats } from "../services/attendances.service";
import { generateAttendancesPdf } from "../generators/attendances.generator";
import { asciiFilename } from "../helpers/text";

export const attendancesRouter = new Hono();

attendancesRouter.post("/", async (c: Context) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = AttendancesBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const body     = parsed.data;
  const stats    = computeAttendanceStats(body.attendances);
  const pdf      = generateAttendancesPdf(body, stats);
  const filename = asciiFilename(
    `prisustva_${body.subject.code}_${new Date().toISOString().slice(0, 10)}.pdf`,
  );

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
