import type { ZodTypeAny, z } from "zod";
import type { Context } from "hono";
import { HTTPException } from "hono/http-exception";

/** Parse and validate a request body against a Zod schema.
 *  Throws HTTPException(400) on invalid payload. */
export async function parseBody<T extends ZodTypeAny>(
  c: Context,
  schema: T,
): Promise<z.infer<T>> {
  const body = await c.req.json().catch(() => ({}));
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new HTTPException(400, { message: result.error.issues[0]?.message ?? "Neispravan zahtev" });
  }
  return result.data;
}
