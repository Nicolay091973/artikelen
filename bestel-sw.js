// Service worker voor de Magazijn bestel app.
// Pagina en iconen: eerst het netwerk (altijd de nieuwste versie), anders de bewaarde kopie.
// Alles wat niet bij deze app hoort, laat hij ongemoeid.
const CACHE = "bestel-v2";
const FILES = ["magazijn-bestel-app-online.html", "bestel-manifest.webmanifest", "jspdf.umd.min.js", "bestel-icon-192.png", "bestel-icon-512.png"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== self.location.origin) return;
  const mine = FILES.some((f) => url.pathname.endsWith("/" + f));
  if (!mine) return;
  e.respondWith(
    fetch(req)
      .then((res) => {
        const copy = res.clone();
        caches.open(CACHE).then((c) => c.put(req, copy));
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true }).then((r) => r || caches.match(FILES[0])))
  );
});
