import { Hono } from "hono";
import type { Context } from "hono";
import { ExamRegistrationsBodySchema } from "../schemas/examRegistrations.schema";
import { generateExamRegistrationsExcel } from "../generators/examRegistrations.generator";

export const examRegistrationsRouter = new Hono();

examRegistrationsRouter.post("/", async (c: Context) => {
  const raw    = await c.req.json().catch(() => null);
  const parsed = ExamRegistrationsBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const { termName, subjectName, examAt, registrations } = parsed.data;
  const buffer = await generateExamRegistrationsExcel(termName, subjectName, examAt, registrations);

  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type":        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="prijavljeni_studenti.xlsx"`,
    },
  });
});
