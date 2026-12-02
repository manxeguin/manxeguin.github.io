const CACHE_NAME = 'tres-cerditos-af8967a5';
const CACHE_PREFIX = 'tres-cerditos-';
const PRECACHE_ASSETS = [
  "./",
  "./app.min.js",
  "./assets/audio/page1_intro.mp3",
  "./assets/audio/page1_popup.mp3",
  "./assets/audio/page2_intro.mp3",
  "./assets/audio/page2_popup.mp3",
  "./assets/audio/page3_intro.mp3",
  "./assets/audio/page3_popup.mp3",
  "./assets/audio/page4_intro.mp3",
  "./assets/audio/page4_popup.mp3",
  "./assets/cutouts/pig1_action.webp",
  "./assets/cutouts/pig1_idle.webp",
  "./assets/cutouts/pig2_action.webp",
  "./assets/cutouts/pig2_idle.webp",
  "./assets/cutouts/pig3_action.webp",
  "./assets/cutouts/pig3_idle.webp",
  "./assets/cutouts/wolf_blow.webp",
  "./assets/cutouts/wolf_burned.webp",
  "./assets/cutouts/wolf_idle.webp",
  "./assets/icon-192.png",
  "./assets/icon-512.png",
  "./harness.js",
  "./index.html",
  "./manifest.json"
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(PRECACHE_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  // Only drop this story's old caches: both stories share the origin, and each has its own scope.
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k.startsWith(CACHE_PREFIX) && k !== CACHE_NAME).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  // Cache-first for heavy art and audio: 0 ms once installed.
  if (/\.(webp|png|mp3|wav|jpg|jpeg)$/i.test(new URL(req.url).pathname)) {
    event.respondWith(
      caches.match(req).then((cached) => cached || fetch(req).then((res) => {
        const copy = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, copy));
        return res;
      }))
    );
    return;
  }

  // Network-first for HTML/JS so a new deploy lands immediately, cached copy when offline.
  event.respondWith(
    fetch(req).then((res) => {
      const copy = res.clone();
      caches.open(CACHE_NAME).then((c) => c.put(req, copy));
      return res;
    }).catch(() => caches.match(req))
  );
});
