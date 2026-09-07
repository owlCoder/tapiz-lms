import { createMiddleware } from "hono/factory";
import { MessageCode } from "../../shared/errorCode";
import { structuredError } from "../../shared/result";

/**
 * Paths that must stay reachable on a standby runtime — health probes and API
 * documentation only. Deliberately no "audited safe read" allowlist beyond this:
 * every other path/method is blocked by default on standby until individually
 * audited (deny-by-default, not deny-by-HTTP-method).
 */
const STANDBY_SAFE_EXACT_PATHS = new Set<string>([
  "/api/health",
  "/api/health/live",
  "/api/health/ready",
  "/api/openapi.json",
  "/api/docs",
  "/api/swagger",
]);

/**
 * Factory so tests can inject ownership state directly (via `resolveRuntimeOwnership`)
 * without mutating process.env or re-importing app.ts — config.ts's module-level
 * consts are resolved once at real boot, so per-test env swaps would not reliably
 * take effect on a re-imported module in the same test process.
 */
export function createRuntimeOwnershipGate(state: { isWriteAuthoritative: boolean }) {
  return createMiddleware(async (c, next) => {
    const path = new URL(c.req.url).pathname;
    if (STANDBY_SAFE_EXACT_PATHS.has(path) || state.isWriteAuthoritative) {
      return next();
    }
    return c.json(
      { ...structuredError(MessageCode.RUNTIME_STANDBY), requestId: c.get("correlationId") },
      503,
    );
  });
}
