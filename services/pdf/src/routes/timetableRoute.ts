import { Hono } from "hono";
import type { Context } from "hono";
import { TimetableBodySchema } from "../schemas/timetable.schema";
import { generateTimetablePdf } from "../generators/timetable.generator";
import { asciiFilename } from "../helpers/text";

export const timetableRouter = new Hono();

// Server-to-server only (called from apps/api's TimetablePdfClient), same x-api-secret
// convention as transcriptRoute.ts.
timetableRouter.post("/", async (c: Context) => {
  const secret = process.env.PDF_SERVICE_SECRET;
  const provided = c.req.header("x-api-secret");
  if (!secret || provided !== secret) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const raw = await c.req.json().catch(() => null);
  const parsed = TimetableBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const body = parsed.data;
  const pdf  = generateTimetablePdf(body);

  const slug      = asciiFilename(body.studyProgramLabel).toLowerCase().replace(/\s+/g, "_");
  const semesters = body.sections?.map((s) => s.semester) ?? (body.semester != null ? [body.semester] : []);
  const semPart   = semesters.length > 0 ? `_s${semesters.join("-")}` : "";
  const filename  = `raspored_${slug}${semPart}_${body.academicYear.replace("/", "-")}.pdf`;

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
