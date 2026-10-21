// Telemetry integration for the LMS REST API.
//
// `@tapizlabs/telemetry` is ESM-only ("type": "module") while this project is
// compiled as CommonJS (tsconfig module: Node16), so it must be loaded via a
// dynamic import() rather than a static import. We keep that detail contained
// here and expose plain functions to the rest of the app.
//
// Errors are reported explicitly from the Hono error handler. We intentionally do
// NOT install the SDK's global Node handlers (they replace the default
// `uncaughtException` behavior, which we will only flip on once migrated to
// `uncaughtExceptionMonitor` — see TELEMETRY-ROLLOUT.md).
//
// Best-effort: when TELEMETRY_URL is unset (local dev) telemetry stays disabled.
//
// Env (server-only, never NEXT_PUBLIC_/VITE_):
//   TELEMETRY_URL   ingest endpoint of a telemetry collector (unset: disabled)
//   TELEMETRY_KEY   ingestKey from `seed:project` (slug "lms-api")
//   APP_VERSION     release (e.g. VERCEL_GIT_COMMIT_SHA)

import type { CaptureOptions } from "@tapizlabs/telemetry" with { "resolution-mode": "import" };

type TelemetrySdk = typeof import("@tapizlabs/telemetry", { with: { "resolution-mode": "import" } });

let sdk: TelemetrySdk | null = null;

/** Loads the SDK and initializes the shared client. No-op when TELEMETRY_URL is unset. */
export async function initTelemetry(): Promise<void> {
  const endpoint = process.env.TELEMETRY_URL;
  if (!endpoint) return;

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
}

/** Reports an error if telemetry is initialized; silently does nothing otherwise. */
export function reportError(error: unknown, options?: CaptureOptions): void {
  sdk?.captureError(error, options);
}

/**
 * Flushes buffered events. Must be awaited before the serverless function returns,
 * since the instance is frozen after the response is sent (see CLAUDE.md).
 */
export async function flushTelemetry(): Promise<void> {
  if (sdk) await sdk.flush();
}
