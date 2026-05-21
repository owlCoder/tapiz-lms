import type { ZodTypeAny, z } from "zod";
import { sendError } from "./errorHandler";
import type { Context } from "hono";

/** Parse and validate a request body against a Zod schema.
 *  Returns the parsed data or calls sendError and returns null. */
export async function parseBody<T extends ZodTypeAny>(
  c: Context,
  schema: T,
): Promise<z.infer<T> | null> {
  const body = await c.req.json().catch(() => ({}));
  const result = schema.safeParse(body);
  if (!result.success) {
    sendError(c, result.error.issues[0]?.message ?? "Neispravan zahtev", 400);
    return null;
  }
  return result.data;
}
