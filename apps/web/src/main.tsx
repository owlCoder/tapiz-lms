// Telemetry is armed before anything else is imported. `./lib/env` (pulled in by
// tapizSdk, telemetry and most of the app) throws at top level when a VITE_* var
// is missing or malformed, and imports are evaluated before any statement here —
// so a static import of the app would kill this module before a single line ran,
// leaving users a blank page and Sentinel with nothing. Everything below the guard
// is therefore loaded dynamically, inside a try/catch.
import { armBootTelemetry, reportBootFailure } from "./lib/bootstrapTelemetry";

armBootTelemetry();

async function bootstrap(): Promise<void> {
  await import("./lib/tapizSdk");
  await import("./lib/env");
  await import("@tapizlabs/ui/fonts");
  await import("./index.css");

  const [
    { StrictMode },
    { createRoot },
    { default: App },
    { AppProviders },
    { initTelemetry },
    { initAccessibility },
    { registerServiceWorker },
  ] = await Promise.all([
    import("react"),
    import("react-dom/client"),
    import("./App"),
    import("./app/providers"),
    import("./lib/telemetry"),
    import("./shared/hooks/useAccessibility"),
    import("./lib/registerSW"),
  ]);

  // Re-init through the app's own module so tracing is installed too; the boot
  // guard above only set up error capture.
  initTelemetry();

  // Apply stored accessibility preferences (font scale, reduced motion) before first paint.
  initAccessibility();

  // Offline app-shell + static-asset caching (production only).
  registerServiceWorker();

  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <AppProviders>
        <App />
      </AppProviders>
    </StrictMode>,
  );
}

void bootstrap().catch(async (error: unknown) => {
  await reportBootFailure(error);
  throw error;
});
