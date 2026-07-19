import { Hono } from "hono";
import { timingSafeEqual } from "crypto";
import type { IInvoiceService } from "../../../Domain/services/billing/IInvoiceService";
import { sendError } from "../../middleware/errorHandler";

/**
 * POST /billing/usage-snapshots/run — protected external cron endpoint; requires the
 * CRON_SECRET bearer token. Same precedent as `/storage/quota-alerts/run`: a scheduled job,
 * not a user, so no `ContractSecurity` variant fits — stays outside the contract manifest,
 * `timingSafeEqual`-compared secret.
 */
export function createBillingUsageSnapshotCronRouter(invoiceService: IInvoiceService): Hono {
  const r = new Hono();

  r.post("/usage-snapshots/run", async (c) => {
    const secret = process.env.CRON_SECRET;
    const provided = Buffer.from(c.req.header("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret ?? ""}`);
    if (!secret || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    const result = await invoiceService.captureUsageSnapshots();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ captured: result.value });
  });

  return r;
}
