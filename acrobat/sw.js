/* Al Naeem Jewellery Acrobat: lets it install as a desktop app and open without internet after first use.
   Always tries the internet first, so updates show straight away. */
var CACHE = 'an-acrobat-v5';
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png']); }));
  self.skipWaiting();
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k.indexOf('an-acrobat-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET') return;
  var mine = url.origin === location.origin && url.pathname.indexOf('/acrobat/') !== -1;
  var cdn = url.hostname === 'cdn.jsdelivr.net';
  if (!mine && !cdn) return;
  var key = (mine && req.mode === 'navigate') ? './index.html' : req;
  e.respondWith(fetch(req, mine ? { cache: 'no-cache' } : undefined).then(function (res) {
    if (res && (res.ok || res.type === 'opaque')) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(key, copy); }); }
    return res;
  }).catch(function () {
    return caches.match(key).then(function (hit) { return hit || caches.match(req); });
  }));
});
