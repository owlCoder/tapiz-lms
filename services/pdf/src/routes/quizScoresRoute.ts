import { Hono } from "hono";
import type { Context } from "hono";
import { QuizScoresBodySchema } from "../schemas/quizScores.schema";
import { generateQuizScoresPdf } from "../generators/quizScores.generator";
import { asciiFilename } from "../helpers/text";

export const quizScoresRouter = new Hono();

quizScoresRouter.post("/", async (c: Context) => {
  const raw    = await c.req.json().catch(() => null);
  const parsed = QuizScoresBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const pdf      = generateQuizScoresPdf(parsed.data);
  const filename = asciiFilename(
    `poeni-${parsed.data.bankName}`.replace(/[^a-z0-9_\- ]/gi, "_"),
  ) + ".pdf";

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
