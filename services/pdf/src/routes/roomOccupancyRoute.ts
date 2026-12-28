import { Hono } from "hono";
import type { Context } from "hono";
import { RoomOccupancyBodySchema } from "../schemas/roomOccupancy.schema";
import { generateRoomOccupancyPdf } from "../generators/roomOccupancy.generator";
import { asciiFilename } from "../helpers/text";

export const roomOccupancyRouter = new Hono();

// Server-to-server only (called from apps/api's TimetablePdfClient), same x-api-secret
// convention as timetableRoute.ts.
roomOccupancyRouter.post("/", async (c: Context) => {
  const secret = process.env.PDF_SERVICE_SECRET;
  const provided = c.req.header("x-api-secret");
  if (!secret || provided !== secret) {
    return c.json({ error: "Unauthorized" }, 401);
  }

  const raw = await c.req.json().catch(() => null);
  const parsed = RoomOccupancyBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const body = parsed.data;
  const pdf  = generateRoomOccupancyPdf(body);

  const slug     = asciiFilename(body.studyProgramLabel).toLowerCase().replace(/\s+/g, "_");
  const semPart  = body.semester != null ? `_s${body.semester}` : "";
  const filename = `zauzece_ucionica_${slug}${semPart}_${body.academicYear.replace("/", "-")}.pdf`;

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
