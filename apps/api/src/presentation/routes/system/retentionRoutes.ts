import { Hono } from "hono";
import type { IRetentionService } from "../../../Domain/services/maintenance/IRetentionService";
import type { IDocumentContentGcService } from "../../../Domain/services/documents/IDocumentContentGcService";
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
export function createRetentionRouter(
  retentionService: IRetentionService,
  documentContentGcService: IDocumentContentGcService,
): Hono {
  const r = new Hono();

  r.post("/run", async (c) => {
    if (!isCronAuthorized(c.req.header("authorization"))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const dryRun = c.req.query("dryRun") === "1";
    const report = await retentionService.run({ dryRun });
    return c.json(report);
  });

  /**
   * POST /retention/document-content-gc[?dryRun=1][&cursor=…] — deletes document body objects in
   * storage that no document points at. `done: false` returns `nextCursor`; the cron passes it back
   * to continue. `failures > 0` means storage calls failed and the sweep must be treated as unclean.
   */
  r.post("/document-content-gc", async (c) => {
    if (!isCronAuthorized(c.req.header("authorization"))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const dryRun = c.req.query("dryRun") === "1";
    const cursor = c.req.query("cursor") || undefined;
    // A file list cursor is `<ISO time>|<file id>`.
    if (cursor !== undefined && Number.isNaN(Date.parse(cursor.split("|")[0]!))) return c.json({ error: "Invalid cursor" }, 400);
    const report = await documentContentGcService.run({ dryRun, cursor });
    return c.json(report);
  });

  return r;
}
