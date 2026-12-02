// Garde une copie du jeu sur la tablette pour qu'il marche sans internet.
// Le jeu s'ouvre depuis la copie, puis se met à jour en arrière-plan pour la fois suivante.
const CACHE = "poppy-v1";
const FICHIERS = [
  "./",
  "index.html",
  "style.css",
  "textes.js",
  "manifest.webmanifest",
  "js/sons.js",
  "js/camera.js",
  "js/detection.js",
  "js/bulles.js",
  "js/jeu.js",
];
// Facultatifs : leur absence ne doit pas empêcher le jeu de marcher hors ligne.
const EXTRAS = [
  "icones/icone-192.png",
  "icones/icone-512.png",
  "icones/icone-512-adaptative.png",
  "https://fonts.googleapis.com/css2?family=Baloo+2:wght@600;800&display=swap",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(FICHIERS).then(() => Promise.all(EXTRAS.map((f) => c.add(f).catch(() => {})))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  e.respondWith(
    caches.open(CACHE).then(async (cache) => {
      const copie = await cache.match(e.request, { ignoreSearch: true });
      const reseau = fetch(e.request)
        .then((reponse) => {
          if (reponse.ok || reponse.type === "opaque") cache.put(e.request, reponse.clone());
          return reponse;
        })
        .catch(() => copie);
      return copie || reseau;
    })
  );
});
