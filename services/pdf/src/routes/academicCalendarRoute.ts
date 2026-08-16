import { Hono } from "hono";
import type { Context } from "hono";
import { generateAcademicCalendarPdf } from "../generators/academicCalendar.generator";
import { AcademicCalendarBodySchema } from "../schemas/academicCalendar.schema";
import { asciiFilename } from "../helpers/text";

export const academicCalendarRouter = new Hono();

academicCalendarRouter.post("/", async (c: Context) => {
  const secret = process.env.PDF_SERVICE_SECRET;
  if (!secret || c.req.header("x-api-secret") !== secret) return c.json({ error: "Unauthorized" }, 401);
  const parsed = AcademicCalendarBodySchema.safeParse(await c.req.json().catch(() => null));
  if (!parsed.success) return c.json({ error: "Neispravan zahtev za izvoz kalendara" }, 400);
  const pdf = generateAcademicCalendarPdf(parsed.data);
  const faculty = asciiFilename(parsed.data.facultyName).toLowerCase().replace(/\s+/g, "_");
  const filename = `radni_kalendar_${faculty}_${parsed.data.academicYear.replace("/", "-")}.pdf`;
  return new Response(pdf as unknown as BodyInit, { headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${filename}"` } });
});
