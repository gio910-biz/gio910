/* GIO910 RCOS v8.5.3 Zero-Trust Unified Ecosystem — Resilient Offline-First Service Worker */
const CACHE_NAME = 'gio910-rcos-v853-zero-trust-20261201';
const PRECACHE = ['/', '/index.html', '/portal.html', '/halaman/rcos/rcos.html', '/halaman/investasi/investasi.html', '/halaman/gerai/gerai.html', '/halaman/karir/karir.html', '/halaman/parameter/parameter.html', '/halaman/ekosistem/ekosistem.html', '/manifest.webmanifest', '/manifest.json', '/aset/assets/kai-config.js', '/aset/assets/tailwind.css', '/aset/assets/kai-theme.css'];
self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => Promise.allSettled(PRECACHE.map((url) => cache.add(url)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url);
  if (u.origin !== self.location.origin || u.pathname.startsWith('/api/')) return;
  event.respondWith(
    fetch(req).then((resp) => {
      if (resp && resp.status === 200 && resp.type === 'basic') {
        const clone = resp.clone();
        caches.open(CACHE_NAME).then((c) => c.put(req, clone)).catch(() => {});
      }
      return resp;
    }).catch(() => caches.match(req).then((hit) => hit || caches.match('/index.html') || caches.match('/')))
  );
});
