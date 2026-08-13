import { Hono } from "hono";
import type { StorageQuotaAlertService } from "../../../Application/services/storage/StorageQuotaAlertService";
import { sendError } from "../../middleware/errorHandler";
import { isCronAuthorized } from "../../middleware/cronAuth";

/**
 * POST /storage/quota-alerts/run — protected external cron endpoint; requires the
 * CRON_SECRET bearer token. Same precedent as `/attendance/flush`/`/retention/run`:
 * a scheduled job, not a user, so no `ContractSecurity` variant fits — stays outside
 * the contract manifest, `timingSafeEqual`-compared secret.
 */
export function createStorageQuotaAlertRouter(storageQuotaAlertService: StorageQuotaAlertService): Hono {
  const r = new Hono();

  r.post("/quota-alerts/run", async (c) => {
    if (!isCronAuthorized(c.req.header("authorization"))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const result = await storageQuotaAlertService.checkAndSendAlerts();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ sent: result.value });
  });

  return r;
}
