/* SLATE offline support. Upload this file next to slate.html (same folder).
   It only handles the SLATE page itself; it never touches the rest of the site. */
const CACHE = "slate-offline-v5";
const page = () => new URL(self.registration.scope);

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const res = await fetch(page().href, { cache: "reload" });
    if (!res.ok) throw new Error("SLATE page not reachable");
    await (await caches.open(CACHE)).put(page().pathname, res);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter((n) => n.startsWith("slate-offline-") && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

/* Newest version when online, saved copy when offline. Links with ?k= or ?embed= work too. */
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);
  if (event.request.mode !== "navigate" || url.origin !== location.origin || url.pathname !== page().pathname) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      const res = await fetch(event.request);
      if (res.ok) event.waitUntil(cache.put(url.pathname, res.clone()));
      return res;
    } catch (err) {
      const saved = await cache.match(url.pathname);
      if (saved) return saved;
      throw err;
    }
  })());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil((async () => {
    const open = await self.clients.matchAll({ type: "window" });
    if (open.length) return open[0].focus();
    return self.clients.openWindow(page().href);
  })());
});
