// The app version of this site was withdrawn. This removes the helper it left behind.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith("anj-gold-3d-")) await caches.delete(k); await self.registration.unregister(); })()));
