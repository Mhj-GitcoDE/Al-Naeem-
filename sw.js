/* Offline support. Online: always get the newest files (so updates show straight away).
   Offline or very slow network: use the copy saved on the phone. */
var CACHE = 'alnaeem-stock-v8';
var ASSETS = ['./', './index.html', './styles.css', './parser.js', './report.js', './app.js', './manifest.webmanifest',
  './icons/icon-180.png', './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png', './icons/favicon-32.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(ASSETS.map(function (u) { return new Request(u, { cache: 'reload' }); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request;
  var url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (url.pathname.indexOf('/gold-calculator/') !== -1) return; /* separate page, not part of the stock app */
  if (url.pathname.indexOf('/acrobat/') !== -1) return; /* Al Naeem Jewellery Acrobat, separate page */
  if (url.pathname.indexOf('/gold-3d-designs/') !== -1) return; /* 3D gold designs website, separate page */
  var key = req.mode === 'navigate' ? './index.html' : req;
  e.respondWith(caches.open(CACHE).then(function (cache) {
    var net = fetch(req, { cache: 'no-cache' }).then(function (res) {
      if (res && res.ok) cache.put(key, res.clone());
      return res;
    });
    var timeout = new Promise(function (resolve) { setTimeout(resolve, 3500); });
    return Promise.race([net, timeout]).then(function (res) {
      return res || cache.match(key, { ignoreSearch: true }).then(function (hit) { return hit || net; });
    }).catch(function () {
      return cache.match(key, { ignoreSearch: true });
    });
  }));
});
