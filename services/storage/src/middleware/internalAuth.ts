/**
 * `/internal/*` plane auth — two mechanisms per planstorage.md section 8:
 *  - HMAC-signature verification for the AV scan callback
 *  - shared-secret header for the cron jobs-tick trigger (same pattern as
 *    the LMS attendance-flush cron secret)
 */
import type { Context, MiddlewareHandler } from "hono";
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyHmacSignature(rawBody: string, signatureHeader: string | undefined): boolean {
  const secret = process.env.INTERNAL_HMAC_SECRET;
  if (!secret || !signatureHeader) return false;

  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const expectedBuf = Buffer.from(expected, "hex");
  const providedBuf = Buffer.from(signatureHeader, "hex");
  if (expectedBuf.length !== providedBuf.length) return false;
  return timingSafeEqual(expectedBuf, providedBuf);
}

export const cronSecretAuth: MiddlewareHandler = async (c, next) => {
  const secret = process.env.CRON_SECRET;
  const provided = c.req.header("x-cron-secret");
  if (!secret || provided !== secret) {
    return c.json({ error: "Unauthorized" }, 401);
  }
  await next();
};
