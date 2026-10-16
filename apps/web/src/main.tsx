// Telemetry is armed before anything else is imported. `./lib/env` (pulled in by
// tapizSdk, telemetry and most of the app) throws at top level when a VITE_* var
// is missing or malformed, and imports are evaluated before any statement here —
// so a static import of the app would kill this module before a single line ran,
// leaving users a blank page and Sentinel with nothing. Everything below the guard
// is therefore loaded dynamically, inside a try/catch.
import { armBootTelemetry, reportBootFailure } from "./lib/bootstrapTelemetry";

armBootTelemetry();

async function bootstrap(): Promise<void> {
  // Start independent boot resources together. In particular, CSS should not
  // wait behind SDK initialization before the browser can parse it.
  await Promise.all([
    import("./lib/tapizSdk"),
    import("./lib/env"),
    import("./index.css"),
    // Imported from JS, not via `@import` in index.css: Tailwind inlines CSS imports without
    // rebasing their relative url()s, so the Inter files resolved to /assets/files/*.woff2 and the
    // SPA rewrite answered with index.html. Through Vite's own CSS pipeline the fonts are emitted.
    import("@tapizlabs/ui/fonts.css"),
  ]);

  const [
    { StrictMode },
    { createRoot },
    { default: App },
    { AppProviders },
    { initTelemetry },
    { initAccessibility },
    { registerServiceWorker },
    { i18nReady },
  ] = await Promise.all([
    import("react"),
    import("react-dom/client"),
    import("./App"),
    import("./app/providers"),
    import("./lib/telemetry"),
    import("./shared/hooks/useAccessibility"),
    import("./lib/registerSW"),
    import("./i18n/config"),
  ]);

  await i18nReady;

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

  // React now owns the loading state (including lazy route chunks). Wait for
  // its first committed DOM node before removing the zero-JS splash.
  const root = document.getElementById("root")!;
  const removeStaticSplash = () =>
    requestAnimationFrame(() => document.getElementById("boot-splash")?.remove());
  if (root.childElementCount > 0) {
    removeStaticSplash();
  } else {
    const observer = new MutationObserver(() => {
      if (root.childElementCount === 0) return;
      observer.disconnect();
      removeStaticSplash();
    });
    observer.observe(root, { childList: true });
  }
}

void bootstrap().catch(async (error: unknown) => {
  await reportBootFailure(error);
  throw error;
});
