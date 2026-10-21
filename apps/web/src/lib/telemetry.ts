// Browser telemetry for the Tapiz LMS frontend (Vite). init() installs the
// global window.onerror / unhandledrejection handlers, so it must run before the
// React tree renders (see main.tsx). Best-effort: when the endpoint env is unset
// (e.g. local dev) telemetry stays disabled and the app behaves as before.
//
// Env (set in Vercel, VITE_ prefix - exposed to the browser bundle):
//   VITE_TELEMETRY_URL   ingest endpoint of a telemetry collector (unset: disabled)
//   VITE_TELEMETRY_KEY   ingestKey from `seed:project` (slug "lms-web")
//   VITE_APP_VERSION     release (e.g. VERCEL_GIT_COMMIT_SHA)
//
// Tracing is a separate opt-in singleton (initTracing/startSpan) - nothing is
// auto-instrumented; callers must explicitly wrap the operations they want
// traced. Reuses the same ingest endpoint/project/key as error capture since
// it's the same Sentinel project, just a different ingest sub-path.

import { init, initTracing } from "@tapizlabs/telemetry";
import { env } from "./env";

export function initTelemetry(): void {
  if (!env.telemetryUrl) return; // telemetry disabled when unset

  init({
    endpoint: env.telemetryUrl,
    project: "lms-web",
    ingestKey: env.telemetryKey,
    release: env.appVersion,
    environment: import.meta.env.PROD ? "production" : "development",
    sampleRate: 1,
  });

  initTracing({
    endpoint: `${env.telemetryUrl}/tracing`,
    project: "lms-web",
    ingestKey: env.telemetryKey,
    release: env.appVersion,
    environment: import.meta.env.PROD ? "production" : "development",
  });
}
