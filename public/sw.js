const CACHE = "wj-v26.12.18.20-r1";
const SHELL = [
  "./",
  "./index.html",
  "./manifest.json",
  "./assets/css/styles.css",
  "./assets/js/app.js",
  "./assets/js/config.js",
  "./assets/css/files.css",
  "./assets/css/theme-sky.css",
  "./assets/js/files-core.js",
  "./assets/js/nav-extra.js",
  "./assets/js/theme.js",
  "./assets/js/click-actions.js",
  "./assets/js/files-mount.js",
  "./assets/js/gen.js",
  "./assets/css/gen.css",
  "./assets/css/print.css",
  "./assets/css/touch.css",
  "./404.html",
  "./images/logo.webp",
  "./fonts/fonts.css",
  "./fonts/cairo-arabic-400-normal.woff2",
  "./fonts/cairo-arabic-500-normal.woff2",
  "./fonts/cairo-arabic-600-normal.woff2",
  "./fonts/cairo-arabic-700-normal.woff2",
  "./fonts/cairo-arabic-800-normal.woff2",
  "./fonts/cairo-arabic-900-normal.woff2",
  "./fonts/cairo-latin-400-normal.woff2",
  "./fonts/cairo-latin-500-normal.woff2",
  "./fonts/cairo-latin-600-normal.woff2",
  "./fonts/cairo-latin-700-normal.woff2",
  "./fonts/cairo-latin-800-normal.woff2",
  "./fonts/cairo-latin-900-normal.woff2",
  "./fonts/material-icons-round.woff2",
  "./images/icon-512-v2.png",
  "./images/icon-192-v2.png",
  "./images/icon-maskable-512-v2.png",
  "./images/apple-touch-icon-v2.png",
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)),
      );
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("message", (e) => {
  if (e.data === "SKIP_WAITING") self.skipWaiting();
});
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (!url.protocol.startsWith("http")) return;
  if (url.hostname.endsWith("supabase.co")) return;
  if (
    req.mode === "navigate" ||
    url.pathname.endsWith("/") ||
    url.pathname.endsWith(".html")
  ) {
    e.respondWith(networkFirst(req));
  } else {
    e.respondWith(cacheFirst(req));
  }
});
async function networkFirst(req) {
  const cache = await caches.open(CACHE);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return (
      (await cache.match(req, { ignoreSearch: true })) ||
      (await cache.match("./index.html")) ||
      Response.error()
    );
  }
}
async function cacheFirst(req) {
  const cache = await caches.open(CACHE);
  const hit = await cache.match(req);
  if (hit) return hit;
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    return Response.error();
  }
}
