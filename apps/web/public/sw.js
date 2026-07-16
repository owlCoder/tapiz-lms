/* Tapiz LMS service worker — offline support for the app shell and static assets.
 *
 * Strategy:
 *  - Navigations: network-first, falling back to the last cached index.html when
 *    offline (fresh deploys always win while online).
 *  - Same-origin static assets (/assets/*, fonts, svg/png): cache-first — Vite
 *    output is content-hashed, so a cached asset can never be stale.
 *  - API calls and cross-origin requests (storage download URLs are signed and
 *    expiring) are never cached here.
 */
const SHELL_CACHE = "tapiz-shell-v1";
const ASSET_CACHE = "tapiz-assets-v1";

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(SHELL_CACHE));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== ASSET_CACHE)
          .map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});

function isStaticAsset(url) {
  return (
    url.origin === self.location.origin &&
    (url.pathname.startsWith("/assets/") ||
      /\.(?:woff2?|ttf|svg|png|ico|webp)$/.test(url.pathname))
  );
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // App-shell navigation: network-first with offline fallback.
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const response = await fetch(request);
          const cache = await caches.open(SHELL_CACHE);
          cache.put("/index.html", response.clone());
          return response;
        } catch {
          const cached = await caches.match("/index.html");
          return cached ?? Response.error();
        }
      })(),
    );
    return;
  }

  if (!isStaticAsset(url)) return; // API/cross-origin: always network

  // Content-hashed static assets: cache-first.
  event.respondWith(
    (async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      const response = await fetch(request);
      if (response.ok) {
        const cache = await caches.open(ASSET_CACHE);
        cache.put(request, response.clone());
      }
      return response;
    })(),
  );
});
