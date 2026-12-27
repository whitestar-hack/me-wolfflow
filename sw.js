'use strict';
// Garde seulement les fichiers publics de la page, pour qu'elle s'ouvre sans réseau. Jamais les données.
const NOM = 'page-3', FICHIERS = ['/', '/manifest.webmanifest', '/assets/style.css', '/assets/nacl.js', '/assets/scrypt.js', '/assets/app.js', '/assets/host-grotesk.woff2', '/assets/icon.svg', '/assets/icone-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NOM).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n !== NOM).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), f = u.pathname;
  if (e.request.method !== 'GET' || u.origin !== location.origin || !FICHIERS.includes(f)) return;
  e.respondWith((async () => {
    const c = await caches.open(NOM);
    const reseau = fetch(f, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(f, r.clone()); return r; });
    reseau.catch(() => { });
    const lent = new Promise(r => setTimeout(r, 4000)).then(() => c.match(f)).then(r => r || reseau);
    try { const r = await Promise.race([reseau, lent]); return r.ok ? r : (await c.match(f)) || r; } catch { return (await c.match(f)) || Response.error(); }
  })());
});
