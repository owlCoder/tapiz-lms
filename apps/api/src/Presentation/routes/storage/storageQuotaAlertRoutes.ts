import { Hono } from "hono";
import { timingSafeEqual } from "crypto";
import type { StorageQuotaAlertService } from "../../../Application/services/storage/StorageQuotaAlertService";
import { sendError } from "../../middleware/errorHandler";

/**
 * POST /storage/quota-alerts/run — protected external cron endpoint; requires the
 * CRON_SECRET bearer token. Same precedent as `/attendance/flush`/`/retention/run`:
 * a scheduled job, not a user, so no `ContractSecurity` variant fits — stays outside
 * the contract manifest, `timingSafeEqual`-compared secret.
 */
export function createStorageQuotaAlertRouter(storageQuotaAlertService: StorageQuotaAlertService): Hono {
  const r = new Hono();

  r.post("/quota-alerts/run", async (c) => {
    const secret = process.env.CRON_SECRET;
    const provided = Buffer.from(c.req.header("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret ?? ""}`);
    if (!secret || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const result = await storageQuotaAlertService.checkAndSendAlerts();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ sent: result.value });
  });

  return r;
}
