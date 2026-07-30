// Boot-time telemetry guard for the Vite frontend.
//
// Why this is separate from `telemetry.ts`: that module imports `./env`, whose
// Zod parse throws at top level when a VITE_* var is missing or malformed. Module
// imports are evaluated before any statement in the importing module, so by the
// time `main.tsx` reaches its `initTelemetry()` call the app has already died —
// the user gets a blank page and Sentinel never hears about it. A guard that
// imports `env` would throw for the same reason, so this file deliberately reads
// `import.meta.env` directly and does its own narrowing instead.
//
// Keep this module dependency-free apart from the SDK: anything it imports runs
// before the guard is armed, which is exactly the failure it exists to catch.

import { captureError, flush, init } from "@tapizlabs/telemetry";

/** Reads a VITE_ var without going through the validated `env` module. */
function readEnv(key: string): string | undefined {
  const value = (import.meta.env as Record<string, unknown>)[key];
  return typeof value === "string" && value !== "" ? value : undefined;
}

let armed = false;

/**
 * Initializes error capture only (no tracing — that stays in `telemetry.ts`,
 * which runs once the app is known to be healthy). No-op when the endpoint is
 * unset, and never throws: telemetry must not become the reason boot fails.
 */
export function armBootTelemetry(): void {
  if (armed) return;

  const endpoint = readEnv("VITE_TELEMETRY_URL");
  if (!endpoint) return;

  try {
    init({
      endpoint,
      project: "lms-web",
      ingestKey: readEnv("VITE_TELEMETRY_KEY"),
      release: readEnv("VITE_APP_VERSION"),
      environment: import.meta.env.PROD ? "production" : "development",
      sampleRate: 1,
    });
    armed = true;
  } catch {
    // Ignore: a broken telemetry setup must not block the app from booting.
  }
}

/**
 * Reports a crash that happened while loading the app, then flushes.
 *
 * Awaited by the caller because the page is about to show a dead shell and the
 * SDK's batching timer may never fire. Beyond the flush this stays silent — it
 * does not render UI, so the caller decides what the user sees.
 */
export async function reportBootFailure(error: unknown): Promise<void> {
  armBootTelemetry();
  if (!armed) return;

  try {
    captureError(error, {
      severity: "fatal",
      context: { phase: "bootstrap" },
    });
    await flush();
  } catch {
    // Reporting failed; nothing further we can do from a already-broken boot.
  }
}
