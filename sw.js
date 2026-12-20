/* P’tits Pas — service worker
   Garde l’app en cache pour qu’elle s’ouvre vite et marche sans connexion. */

const VERSION = "1.0.0";
const CACHE_PREFIX = "petits-pas-";
const CACHE_NAME = `${CACHE_PREFIX}${VERSION}`;
const INDEX_URL = new URL("./index.html", self.location.href).href;

const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.webmanifest",
  "./assets/fonts/caveat.woff2",
  "./assets/fonts/dmsans.woff2",
  "./assets/fonts/fraunces.woff2",
  "./assets/fonts/fraunces-italic.woff2",
  "./assets/icons/favicon.svg",
  "./assets/icons/icon.svg",
  "./assets/icons/icon-96.png",
  "./assets/icons/icon-192.png",
  "./assets/icons/icon-512.png",
  "./assets/icons/icon-maskable.svg",
  "./assets/icons/icon-maskable-512.png",
  "./assets/icons/apple-touch-icon.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(APP_SHELL))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Pages : le réseau d’abord, le cache en secours.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(INDEX_URL, copy));
          }
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(CACHE_NAME);
          return (await cache.match(INDEX_URL)) ||
            (await cache.match("./")) ||
            new Response("P’tits Pas est hors-ligne pour le moment.", {
              status: 503,
              headers: { "Content-Type": "text/plain; charset=utf-8" }
            });
        })
    );
    return;
  }

  // Fichiers de l’app : le cache d’abord, puis le réseau (et on met en cache).
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) return cached;
      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === "basic") {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => new Response("", { status: 504, statusText: "Hors-ligne" }));
    })
  );
});
