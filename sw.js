// Greenle PWA Service Worker (offline cache) - v5.0
const CACHE = 'greenle-pwa-v4-0';
const ASSETS = [
  './',
  './index.html',
  './index.html?v=4.0',
  './install.html',
  './config.json',
  './manifest.json',
  './i18n/he.json',
  './icons/icon-192.png',
  './icons/icon-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS);
    self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.map(k => (k !== CACHE ? caches.delete(k) : Promise.resolve())));
    self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const url = new URL(req.url);

  // Network-first for navigations / HTML (avoid stale UI after updates)
  const isHTML = req.mode === 'navigate' || (req.headers.get('accept') || '').includes('text/html');

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);

    if (isHTML) {
      try {
        const fresh = await fetch(req);
        // Update cache copy (best effort)
        cache.put(req, fresh.clone());
        return fresh;
      } catch (e) {
        const cached = await cache.match(req, { ignoreSearch: true });
        return cached || (await cache.match('./index.html')) || new Response('Offline', { status: 503 });
      }
    }

    // Cache-first for static assets
    const cached = await cache.match(req, { ignoreSearch: true });
    if (cached) return cached;

    try {
      const fresh = await fetch(req);
      return fresh;
    } catch (e) {
      return new Response('Offline', { status: 503 });
    }
  })());
});
