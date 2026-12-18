const CACHE_NAME = "unsaid-app-shell-v4";
const APP_SHELL = [
  "./index.html",
  "./manifest.webmanifest",
  "./assets/apple-touch-icon.png",
  "./assets/pwa-icon-192.png",
  "./assets/pwa-icon-512.png",
  "./assets/pwa-install.css",
  "./assets/pwa-install.js",
  "./assets/mobile-home-hero.css",
  "./assets/password-suggestion.css",
  "./assets/password-suggestion.js",
  "./assets/site-header.css",
  "./assets/site-header.js",
  "./assets/cookie-consent.js",
  "./assets/site-loading.css",
  "./assets/site-loading.js",
  "./assets/theme-crossfade.js",
  "./assets/popup-fades.css",
  "./assets/popup-fades.js",
  "./assets/account-entry-motion.js",
  "./assets/unsaid-api.js",
  "./assets/pull-refresh.js",
  "./css/base.css",
  "./css/shared-sections.css",
  "./css/mood-widget.css",
  "./css/dark-refinement.css",
  "./css/popup-close-theme.css",
  "./css/theme-saturated.css",
  "./css/components.css",
  "./css/tools-motion.css",
  "./css/pages/home.css",
  "./css/pages/home-companion.css"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys
          .filter(key => key.startsWith("unsaid-app-shell-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin || url.pathname.includes("/api/")) return;
  const isNavigation = request.mode === "navigate";
  const isStaticAsset = ["font", "image", "script", "style"].includes(request.destination);
  if (!isNavigation && !isStaticAsset) return;

  event.respondWith(
    fetch(request)
      .then(async response => {
        if (response.ok) {
          try {
            const cache = await caches.open(CACHE_NAME);
            await cache.put(request, response.clone());
          } catch (error) {
            console.error("Unsaid app cache update failed:", error);
          }
        }
        return response;
      })
      .catch(async () => {
        const cachedResponse = await caches.match(request, { ignoreSearch: true });
        if (cachedResponse) return cachedResponse;
        if (isNavigation) {
          const appShell = await caches.match("./index.html");
          if (appShell) return appShell;
        }
        return Response.error();
      })
  );
});
