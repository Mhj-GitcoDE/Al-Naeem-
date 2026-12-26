// Lets the 3D designs be installed as an app and open without internet.
// Online: always the newest files. Offline or very slow: the copy kept on this device. CAD files are never kept.
const CACHE = "anj-gold-3d-v1", FILES = ["./", "assets/lady-relief.jpg", "assets/lady.jpg", "assets/logo.svg", "css/style.css", "fonts/cinzel.woff2", "fonts/michroma.woff2", "fonts/saira.woff2", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png", "icons/icon-maskable-512.png", "js/cad.js", "js/designs.js", "js/frames.js", "js/lock.js", "js/logo.js", "js/main.js", "js/results.js", "js/specs.js", "js/tests.js", "vendor/loaders/GLTFLoader.js", "vendor/three.module.min.js", "vendor/utils/BufferGeometryUtils.js", "manifest.webmanifest"];
const plain = u => { const x = new URL(u, self.registration.scope); x.search = x.hash = ""; return x.href; };
self.addEventListener("install", e => e.waitUntil((async () => {
  const c = await caches.open(CACHE);
  await Promise.all(FILES.map(async f => { const r = await fetch(f, { cache: "no-cache" }); if (!r.ok) throw new Error(f); await c.put(plain(f), r); }));
  await self.skipWaiting();
})()));
// Other Al Naeem apps share this address, so only this app's own older copies are cleared.
self.addEventListener("activate", e => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith("anj-gold-3d-") && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));
self.addEventListener("fetch", e => {
  const q = e.request, u = new URL(q.url);
  if (q.method !== "GET" || !q.url.startsWith(self.registration.scope) || u.pathname.includes("/cad/") || u.searchParams.has("check")) return;
  const key = q.mode === "navigate" ? plain("./") : plain(q.url);
  const net = fetch(q, { cache: "no-cache" }).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy)).catch(() => {})); } return r; });
  e.respondWith((async () => {
    const kept = async () => (await caches.open(CACHE)).match(key);
    try { return await Promise.race([net, new Promise(s => setTimeout(s, 5000))]) || await kept() || await net; }
    catch { return await kept() || Response.error(); }
  })());
});
