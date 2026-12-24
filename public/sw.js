const CACHE = "apf-wellness-v3";
const PRECACHE = [
  "/",
  "/manifest.webmanifest",
  "/icons/apf-elite-logo-192.png",
  "/icons/apf-elite-logo-512.png",
  "/icons/apf-elite-logo-180.png",
  "/icons/apf-elite-logo-maskable-512.png",
  "/sounds/get-back-to-work.mp3",
  "/sounds/rest-is-over.mp3",
];

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(PRECACHE)));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((key) => key !== CACHE).map((key) => caches.delete(key)))).then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request).catch(() => caches.match(event.request).then((cached) => cached || caches.match("/"))),
  );
});
