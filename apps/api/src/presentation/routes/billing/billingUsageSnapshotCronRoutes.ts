import { Hono } from "hono";
import { timingSafeEqual } from "crypto";
import type { IInvoiceService } from "../../../Domain/services/billing/IInvoiceService";
import type { InvoiceDunningService } from "../../../Application/services/billing/InvoiceDunningService";
import { sendError } from "../../middleware/errorHandler";

/** Shared CRON_SECRET bearer check for the scheduled billing jobs below. */
function isAuthorizedCron(c: import("hono").Context): boolean {
  const secret = process.env.CRON_SECRET;
  const provided = Buffer.from(c.req.header("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret ?? ""}`);
  return Boolean(secret) && provided.length === expected.length && timingSafeEqual(provided, expected);
}

/**
 * Scheduled billing jobs — protected external cron endpoints; each requires the CRON_SECRET
 * bearer token. Same precedent as `/storage/quota-alerts/run`: a scheduled job, not a user, so no
 * `ContractSecurity` variant fits — these stay outside the contract manifest, with a
 * `timingSafeEqual`-compared secret.
 */
export function createBillingUsageSnapshotCronRouter(
  invoiceService: IInvoiceService,
  dunningService: InvoiceDunningService,
): Hono {
  const r = new Hono();

  r.post("/usage-snapshots/run", async (c) => {
    if (!isAuthorizedCron(c)) return c.json({ error: "Unauthorized" }, 401);
    const result = await invoiceService.captureUsageSnapshots();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ captured: result.value });
  });

  // Opomene za neplaćene fakture (#163). Bezbedno za ponovno pokretanje: stage se podiže
  // uslovno, pa drugo pokretanje istog dana ne šalje ništa.
  r.post("/dunning/run", async (c) => {
    if (!isAuthorizedCron(c)) return c.json({ error: "Unauthorized" }, 401);
    const result = await dunningService.run();
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
