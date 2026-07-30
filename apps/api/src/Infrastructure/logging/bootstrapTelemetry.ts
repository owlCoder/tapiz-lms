// Boot-time telemetry guard.
//
// Why this exists separately from `telemetry.ts`: that module's `initTelemetry()`
// is called from inside `src/app.ts`, which means it only ever runs if `src/app.ts`
// finishes evaluating. It doesn't, when a module it imports throws at top level —
// e.g. `shared/config.ts`'s `getRequiredEnv()` on a missing env var. ES imports are
// evaluated before any statement in the importing module, so `initTelemetry()` and
// `app.onError(errorHandler)` are both unreachable in exactly the scenario worth
// reporting: the whole API returning 500 on every route, silently.
//
// So this module is imported FIRST by `api/index.ts`, before `../src/app`, and owns
// the two things the request-scoped handler can't cover:
//   1. initializing the SDK early enough to exist when a later import throws
//   2. `reportBootFailure()` — capture + AWAITED flush for a module-load crash
//
// We deliberately do NOT use the SDK's `installGlobalHandlers`. Its Node handlers
// (see @tapizlabs/telemetry `handlers.js`) hook `uncaughtException` and fire-and-forget
// `void client.flush()`. Both are wrong here: `uncaughtException` replaces Node's
// default crash behavior, and an un-awaited flush does not survive the Vercel freeze
// (see apps/api/CLAUDE.md — the instance is frozen once the response is sent). We
// register `uncaughtExceptionMonitor` instead, which observes without suppressing.

import type { CaptureOptions } from "@tapizlabs/telemetry" with { "resolution-mode": "import" };

type TelemetrySdk = typeof import("@tapizlabs/telemetry", { with: { "resolution-mode": "import" } });

let sdk: TelemetrySdk | null = null;
let loading: Promise<void> | null = null;

/**
 * Loads + initializes the SDK. Returns the same promise on repeated calls so the
 * dynamic import happens once per instance. No-op when TELEMETRY_URL is unset.
 *
 * `telemetry.ts`'s `initTelemetry()` calls `mod.init()` too; a second `init()`
 * replaces the client rather than erroring (SDK contract), so the two coexist —
 * whichever runs first wins and the other is a cheap no-op reassignment.
 */
export function bootstrapTelemetry(): Promise<void> {
  if (loading) return loading;

  const endpoint = process.env.TELEMETRY_URL;
  if (!endpoint) {
    loading = Promise.resolve();
    return loading;
  }

  loading = (async () => {
    const mod = await import("@tapizlabs/telemetry");
    mod.init({
      endpoint,
      project: "lms-api",
      ingestKey: process.env.TELEMETRY_KEY,
      release: process.env.APP_VERSION,
      environment: process.env.NODE_ENV === "production" ? "production" : "development",
      installGlobalHandlers: false,
      sampleRate: 1,
    });
    sdk = mod;
    installProcessMonitor(mod);
  })().catch(() => {
    // Telemetry must never be the reason the API fails to boot.
  });

  return loading;
}

let monitorInstalled = false;

/**
 * Observes process-level failures that never reach Hono's `onError` — e.g. a
 * rejection thrown from a background task on a warm instance.
 *
 * `uncaughtExceptionMonitor` (not `uncaughtException`) is deliberate: it fires for
 * observation only and leaves Node's default behavior intact, so adding this does
 * not silently convert a crash into a hang. Flush is fire-and-forget here because
 * the process is already on its way down and there is no response to await against;
 * the awaited path is `reportBootFailure()` below.
 */
function installProcessMonitor(mod: TelemetrySdk): void {
  if (monitorInstalled) return;
  monitorInstalled = true;

  process.on("uncaughtExceptionMonitor", (err) => {
    mod.captureError(err, { severity: "fatal", context: { phase: "uncaughtException" } });
  });

  process.on("unhandledRejection", (reason) => {
    mod.captureError(reason, { severity: "error", context: { phase: "unhandledRejection" } });
    void mod.flush();
  });
}

/**
 * Reports a crash that happened while loading the application module, then flushes.
 *
 * Awaited on purpose: this runs inside the request handler of a serverless invocation,
 * which is frozen the moment we respond, so a fire-and-forget flush would be dropped.
 * The cost (one network round-trip) is only ever paid on an already-broken instance.
 */
export async function reportBootFailure(error: unknown, options?: CaptureOptions): Promise<void> {
  await bootstrapTelemetry();
  if (!sdk) return;

  sdk.captureError(error, {
    severity: "fatal",
    ...options,
    context: { phase: "bootstrap", ...options?.context },
  });
  await sdk.flush();
}
