import { Hono } from "hono";
import type { Context } from "hono";
import { FormsBodySchema } from "../schemas/forms.schema";
import { generateFormsExcel } from "../generators/forms.generator";

export const formsRouter = new Hono();

formsRouter.post("/", async (c: Context) => {
  const raw    = await c.req.json().catch(() => null);
  const parsed = FormsBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const { formTitle, questions, responses } = parsed.data;
  const buffer = await generateFormsExcel(formTitle, questions, responses);

  return new Response(buffer as ArrayBuffer, {
    headers: {
      "Content-Type":        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="forma_odgovori.xlsx"`,
    },
  });
});
