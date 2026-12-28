import { Hono } from "hono";
import type { Context } from "hono";
import { QuestionBankBodySchema } from "../schemas/questionBank.schema";
import { generateQuestionBankPdf } from "../generators/questionBank.generator";

export const questionBankRouter = new Hono();

questionBankRouter.post("/", async (c: Context) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = QuestionBankBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const pdf = generateQuestionBankPdf(parsed.data);

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="question-bank.pdf"`,
    },
  });
});
