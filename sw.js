// Service worker: makes the site work offline and load instantly on repeat visits.
// The cache name changes on each build, so students get fresh content after an update.
const CACHE = 'obgprep-7b300aa0';
const CORE = ['./', 'index.html', 'exam.html', 'plan.html', 'practice.html', 'glossary.html',
  'chapters.html', 'about.html', 'assets/css/style.css', 'assets/js/app.js', 'assets/js/practice.js',
  'assets/js/glossary.js', 'assets/js/chapters.js', 'assets/js/plan.js', 'assets/js/home.js', 'assets/js/exam.js',
  'assets/js/icons.js', 'assets/icon.svg', 'manifest.webmanifest',
  'data/questions.json', 'data/glossary.json', 'data/chapters.json', 'data/plan.json', 'data/search.json'];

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
