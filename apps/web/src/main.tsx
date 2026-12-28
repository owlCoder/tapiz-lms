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
    { initAccessibility },
    { registerServiceWorker },
    { i18nReady },
  ] = await Promise.all([
    import("react"),
    import("react-dom/client"),
    import("./App"),
    import("./app/providers"),
    import("./shared/hooks/useAccessibility"),
    import("./lib/registerSW"),
    import("./i18n/config"),
  ]);

  await i18nReady;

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

void bootstrap();
