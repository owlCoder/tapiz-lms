import { Hono } from "hono";
import type { Context } from "hono";
import { FormsBodySchema } from "../schemas/forms.schema";
import { generateFormsPdf } from "../generators/forms.generator";
import { asciiFilename } from "../helpers/text";

export const formsRouter = new Hono();

formsRouter.post("/", async (c: Context) => {
  const raw = await c.req.json().catch(() => null);
  const parsed = FormsBodySchema.safeParse(raw);
  if (!parsed.success)
    return c.json({ error: "Neispravan payload", details: parsed.error.flatten() }, 400);

  const body     = parsed.data;
  const pdf      = generateFormsPdf(body);
  const title    = body.formTitle ?? "Odgovori";
  const filename = asciiFilename(`${title}_${new Date().toISOString().slice(0, 10)}.pdf`);

  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type":        "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
