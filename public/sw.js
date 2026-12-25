const CACHE = "apf-wellness-v8";
const PRECACHE = [
  "/login",
  "/manifest.webmanifest",
  "/icons/apf-elite-logo-192.png",
  "/icons/apf-elite-logo-512.png",
  "/icons/apf-elite-logo-180.png",
  "/icons/apf-elite-logo-maskable-512.png",
  "/sounds/amy-get-back-to-work.mp3",
  "/sounds/amy-get-off-your-butt.mp3",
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

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const target = event.notification.data?.url || "/client";
  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clients) => {
      const open = clients.find((client) => "focus" in client);
      if (open) {
        open.focus();
        if ("navigate" in open) return open.navigate(target);
        return open;
      }
      return self.clients.openWindow(target);
    }),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  event.respondWith(
    fetch(event.request, { cache: "no-store" }).catch(async () => {
      const cached = await caches.match(event.request);
      if (cached) return cached;
      if (event.request.mode === "navigate") {
        const login = await caches.match("/login");
        if (login) return login;
      }
      return Response.error();
    }),
  );
});
