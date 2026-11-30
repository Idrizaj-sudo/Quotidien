// Garde l'application en mémoire sur le téléphone pour qu'elle marche hors ligne.
// Après une modification de l'application, augmentez ce numéro de version.
const CACHE = "mes-depenses-v8";
const FILES = ["./", "index.html", "manifest.webmanifest", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png"];
// Lecteur de PDF utilisé pour importer les fiches de paie
const PDF_FILES = [
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(FILES).then(() => cache.addAll(PDF_FILES).catch(() => {})))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  if (event.request.method !== "GET") return;
  const url = new URL(event.request.url);
  // Lecteur de PDF : il ne change jamais, on le prend en mémoire d'abord.
  if (url.hostname === "cdnjs.cloudflare.com") {
    event.respondWith(
      caches.match(event.request).then(hit => hit || fetch(event.request).then(response => {
        if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(c => c.put(event.request, copy)); }
        return response;
      }))
    );
    return;
  }
  if (url.origin !== self.location.origin) return;
  // Application : réseau d'abord (pour recevoir les mises à jour), mémoire si pas de connexion.
  event.respondWith(
    fetch(event.request)
      .then(response => {
        if (response.ok) { const copy = response.clone(); caches.open(CACHE).then(c => c.put(event.request, copy)); }
        return response;
      })
      .catch(() => caches.match(event.request, { ignoreSearch: true }).then(hit => hit || caches.match("index.html")))
  );
});
