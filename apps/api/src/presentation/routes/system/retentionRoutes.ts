import { Hono } from "hono";
import type { IRetentionService } from "../../../Domain/services/maintenance/IRetentionService";
import { isCronAuthorized } from "../../middleware/cronAuth";

/**
 * POST /retention/run[?dryRun=1] — protected external cron endpoint; requires the
 * CRON_SECRET bearer token. Stays outside the contract pattern (same precedent as
 * /attendance/flush and /knowledge/flush): no role/feature auth, a dynamic
 * env-backed secret compared via timingSafeEqual.
 *
 * The run is time-budgeted; `done: false` in the response means batches remain
 * and the cron should simply call again (or wait for its next tick).
 */
export function createRetentionRouter(retentionService: IRetentionService): Hono {
  const r = new Hono();

  r.post("/run", async (c) => {
    if (!isCronAuthorized(c.req.header("authorization"))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const dryRun = c.req.query("dryRun") === "1";
    const report = await retentionService.run({ dryRun });
    return c.json(report);
  });

  return r;
}
