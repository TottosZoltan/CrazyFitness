// Offline támogatás: az app és az adatfájlok gyorsítótárazása.
// Saját fájlok: előbb a hálózat (hogy a frissítés megérkezzen), offline a gyorsítótár.
const V = "cf-v4";
const SHELL = ["./", "index.html", "app.js", "style.css", "config.js", "foods.json", "suggest.json", "icon.svg", "manifest.webmanifest"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(SHELL).catch(() => {})).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  const own = u.origin === location.origin;
  const lib = /gstatic\.com|jsdelivr\.net/.test(u.host);
  if (!own && !lib) return; // Firestore és az étel-API mehet a saját útján
  e.respondWith(
    fetch(r).then(res => {
      if (res.ok) { const copy = res.clone(); caches.open(V).then(c => c.put(r, copy)); }
      return res;
    }).catch(() => caches.match(r, { ignoreSearch: false }).then(m => m || caches.match(r, { ignoreSearch: true })))
  );
});
