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

/** Parse and validate path params against a Zod schema.
 *  Throws HTTPException(400) on invalid params. */
export function parseParams<T extends ZodTypeAny>(
  c: Context,
  schema: T,
): z.infer<T> {
  const result = schema.safeParse(c.req.param());
  if (!result.success) {
    throw new HTTPException(400, { message: result.error.issues[0]?.message ?? "Neispravni parametri" });
  }
  return result.data;
}

/** Parse and validate query params against a Zod schema.
 *  Throws HTTPException(400) on invalid query. */
export function parseQuery<T extends ZodTypeAny>(
  c: Context,
  schema: T,
): z.infer<T> {
  const result = schema.safeParse(c.req.query());
  if (!result.success) {
    throw new HTTPException(400, { message: result.error.issues[0]?.message ?? "Neispravan query" });
  }
  return result.data;
}
