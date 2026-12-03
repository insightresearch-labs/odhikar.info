// odhikar.info offline support: the site keeps working without internet after the first visit.
const VERSION = 'odhikar-20261203-1723';
const CORE = ['/', '/index.html', '/manifest.webmanifest', '/icons/favicon.svg', '/icons/icon-192.png',
  '/data/provisions.json', '/data/situations.json', '/data/helplines.json',
  '/data/glossary.json', '/data/guidelines.json', '/data/official-text.json'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const fonts = url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com';
  if (url.origin !== location.origin && !fonts) return;
  if (req.mode === 'navigate') {
    // Network first for each page, so updates arrive; that page's cached copy (or the home page, which can show any page) when offline.
    e.respondWith(fetch(req).then(r => { if (r.ok) { const c = r.clone(); caches.open(VERSION).then(x => x.put(req, c)); } return r; })
      .catch(() => caches.match(req).then(hit => hit || caches.match('/') || caches.match('/index.html'))));
    return;
  }
  // Everything else: serve from cache at once, refresh in the background.
  e.respondWith(caches.open(VERSION).then(cache => cache.match(req).then(hit => {
    const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') cache.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  })));
});
