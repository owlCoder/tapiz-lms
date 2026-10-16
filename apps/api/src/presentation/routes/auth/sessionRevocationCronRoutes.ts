import { Hono } from "hono";
import type { SessionRevocationReconciler } from "../../../Application/services/auth/token/SessionRevocationReconciler";
import { isCronAuthorized } from "../../middleware/cronAuth";

/**
 * POST /auth/revocations/reconcile — protected external cron endpoint (CRON_SECRET bearer), same
 * precedent as `/storage/quota-alerts/run`. Republishes revoked-session markers from the database
 * so a marker lost while Valkey was unreachable from one instance cannot stay missing.
 */
export function createSessionRevocationCronRouter(reconciler: SessionRevocationReconciler): Hono {
  const r = new Hono();

  r.post("/reconcile", async (c) => {
    if (!isCronAuthorized(c.req.header("authorization"))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    return c.json(await reconciler.reconcile());
  });

  return r;
}
