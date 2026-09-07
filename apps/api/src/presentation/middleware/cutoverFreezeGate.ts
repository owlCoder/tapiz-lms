import { createMiddleware } from "hono/factory";
import { MessageCode } from "../../shared/errorCode";
import { structuredError } from "../../shared/result";
import { isCronAuthorized } from "./cronAuth";

const STANDBY_SAFE_EXACT_PATHS = new Set<string>([
  "/api/health",
  "/api/health/live",
  "/api/health/ready",
  "/api/openapi.json",
  "/api/docs",
  "/api/swagger",
]);

/**
 * The flush routes must keep working during a freeze — draining the pending
 * attendance/quiz queue is the entire point of freezing before a cutover. Both
 * are CRON_SECRET-authenticated already; this bypass does not weaken that.
 */
const FREEZE_BYPASS_EXACT_PATHS = new Set<string>([
  "/api/attendance/flush",
  "/api/knowledge/flush",
]);

/**
 * Independent of runtime ownership (see runtimeOwnershipGate.ts). Only meaningful
 * on the runtime that is currently write-authoritative — a standby runtime is
 * already blocked by the ownership gate regardless of this flag. Factory-based
 * for the same test-injection reason as the ownership gate.
 */
export function createCutoverFreezeGate(state: { frozen: boolean }) {
  return createMiddleware(async (c, next) => {
    if (!state.frozen) return next();

    const path = new URL(c.req.url).pathname;
    if (STANDBY_SAFE_EXACT_PATHS.has(path)) return next();
    if (FREEZE_BYPASS_EXACT_PATHS.has(path) && isCronAuthorized(c.req.header("authorization"))) {
      return next();
    }

    return c.json(
      { ...structuredError(MessageCode.CUTOVER_FREEZE), requestId: c.get("correlationId") },
      503,
    );
  });
}
