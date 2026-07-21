/**
 * Registers the offline service worker (public/sw.js) - production builds only,
 * so dev servers and HMR never fight a cached shell.
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !("serviceWorker" in navigator)) return;
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Offline support is best-effort; a failed registration must never break the app.
    });
  });
}
