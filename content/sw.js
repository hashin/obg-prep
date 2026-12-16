// Service worker: makes the site work offline and load instantly on repeat visits.
// The cache name changes on each build, so students get fresh content after an update.
// The CORE list is filled in by tools/build.py. Chapter notes (data/notes/*.json) are cached
// as they are opened, so a student can pre-load everything from the Learn page for offline use.
const CACHE = 'obgprep-{{v}}';
const CORE = {{core}};

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
// Stale-while-revalidate for same-origin GET requests (query strings ignored for cache matching).
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(req, { ignoreSearch: true });
    const net = fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }).catch(() => hit);
    return hit || net;
  }));
});
