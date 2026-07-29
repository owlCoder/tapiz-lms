import { Hono } from "hono";
import { timingSafeEqual } from "crypto";
import type { WeeklyDigestService } from "../../../Application/services/report/WeeklyDigestService";
import { sendError } from "../../middleware/errorHandler";

/**
 * @deprecated Superseded by `/reports/digest/run?cadence=weekly` (#71), which covers both cadences
 * and both audiences. Kept mounted so the existing `weekly-digest.yml` workflow keeps working until
 * it is retired in favour of `digest-weekly.yml` — do not enable both schedules at once, or the
 * weekly digest goes out twice.
 *
 * POST /reports/weekly-digest/run — protected external cron endpoint; requires the
 * CRON_SECRET bearer token. Same precedent as `/storage/quota-alerts/run`/`/retention/run`:
 * a scheduled job, not a user, so no `ContractSecurity` variant fits — stays outside
 * the contract manifest, `timingSafeEqual`-compared secret.
 */
export function createWeeklyDigestCronRouter(weeklyDigestService: WeeklyDigestService): Hono {
  const r = new Hono();

  r.post("/weekly-digest/run", async (c) => {
    const secret = process.env.CRON_SECRET;
    const provided = Buffer.from(c.req.header("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret ?? ""}`);
    if (!secret || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const result = await weeklyDigestService.sendDigests();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ sent: result.value });
  });

  return r;
}
