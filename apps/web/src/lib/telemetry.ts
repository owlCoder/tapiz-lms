// Browser telemetry for the Tapiz LMS frontend (Vite). init() installs the
// global window.onerror / unhandledrejection handlers, so it must run before the
// React tree renders (see main.tsx). Best-effort: when the endpoint env is unset
// (e.g. local dev) telemetry stays disabled and the app behaves as before.
//
// Env (set in Vercel, VITE_ prefix — exposed to the browser bundle):
//   VITE_TELEMETRY_URL   https://sentinel.tapiz.site/api/ingest
//   VITE_TELEMETRY_KEY   ingestKey from `seed:project` (slug "lms-web")
//   VITE_APP_VERSION     release (e.g. VERCEL_GIT_COMMIT_SHA)

import { init } from "@tapizlabs/telemetry";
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
}
