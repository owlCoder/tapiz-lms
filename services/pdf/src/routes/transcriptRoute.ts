import { Hono } from "hono";
import type { Context } from "hono";
import { TranscriptBodySchema } from "../schemas/transcript.schema";
import { generateTranscriptPdf } from "../generators/transcript.generator";
import { asciiFilename } from "../helpers/text";

export const transcriptRouter = new Hono();

transcriptRouter.post("/", async (c: Context) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = TranscriptBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  let body = parsed.data;
  // A student gets a document in their own name only: the name comes from the verified token and
  // whatever the browser sent about the student is dropped.
  const user = c.get("lmsUser");
  if (user?.role === "student") {
    const name = `${user.firstName} ${user.lastName}`.trim();
    if (!name) return c.json({ error: "Forbidden" }, 403);
    body = { ...body, student: { name } };
  }

  const pdf      = generateTranscriptPdf(body);
  const filename = asciiFilename(
    `uverenje_${body.student.name.replace(/\s+/g, "_")}_${new Date().toISOString().slice(0, 10)}.pdf`,
  );

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
