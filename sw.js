/* Service Worker der App: Inhalte kommen immer frisch aus dem Netz. Gespeichert wird nur die Offline-Seite,
   damit Korrekturen und entfernte Beiträge sofort überall gelten. */
const C = "dtv-offline-1", F = ["/offline.html", "/icons/app-192.png"];
self.addEventListener("install", e => { e.waitUntil(caches.open(C).then(c => c.addAll(F)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("dtv-") && n !== C).map(n => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request;
  if (r.mode === "navigate") { e.respondWith(fetch(r).catch(() => caches.match("/offline.html"))); return; }
  if (new URL(r.url).pathname === "/icons/app-192.png") e.respondWith(caches.match(r).then(m => m || fetch(r)));
});
