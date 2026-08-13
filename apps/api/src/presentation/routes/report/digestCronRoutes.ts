import { Hono } from "hono";
import { timingSafeEqual } from "crypto";
import { z } from "zod";
import type { DigestService } from "../../../Application/services/report/DigestService";
import { DIGEST_RUN_CADENCES } from "../../../Domain/models/DigestCadence";
import { sendError } from "../../middleware/errorHandler";

/**
 * POST /reports/digest/run?cadence=daily|weekly — protected external cron endpoint; requires the
 * CRON_SECRET bearer token.
 *
 * Same precedent as `/reports/weekly-digest/run`, `/storage/quota-alerts/run` and `/retention/run`:
 * a scheduled job, not a user, so no `ContractSecurity` variant fits — it stays outside the contract
 * manifest with a `timingSafeEqual`-compared secret. (CRON-secret routes are a documented exception
 * to the contract-first rule; see `apps/api/CLAUDE.md`.)
 *
 * One endpoint, cadence as a query parameter, rather than two endpoints: the work is identical apart
 * from the window, and one cron workflow per cadence already distinguishes the schedules. There is
 * no persistent worker on Vercel, so a daily cadence means a daily cron POST — see
 * `.github/workflows/digest-daily.yml` / `digest-weekly.yml`.
 */
const cadenceQuerySchema = z.object({
  cadence: z.enum(DIGEST_RUN_CADENCES),
});

export function createDigestCronRouter(digestService: DigestService): Hono {
  const r = new Hono();

  r.post("/digest/run", async (c) => {
    const secret = process.env.CRON_SECRET;
    const provided = Buffer.from(c.req.header("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret ?? ""}`);
    if (!secret || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return c.json({ error: "Unauthorized" }, 401);
    }

    const parsed = cadenceQuerySchema.safeParse({ cadence: c.req.query("cadence") });
    if (!parsed.success) {
      return c.json({ error: "cadence must be 'daily' or 'weekly'" }, 400);
    }

    // Awaited in full before responding: Vercel freezes the function once the response is sent, so
    // any in-flight mail would simply not be delivered.
    const result = await digestService.sendDigests(parsed.data.cadence);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
