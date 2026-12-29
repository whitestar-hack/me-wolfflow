'use strict';
// Garde seulement les fichiers publics de la page, pour qu'elle s'ouvre sans réseau. Jamais les données.
const NOM = 'page-7', FICHIERS = ['/', '/manifest.webmanifest', '/assets/style.css', '/assets/nacl.js', '/assets/scrypt.js', '/assets/app.js', '/assets/host-grotesk.woff2', '/assets/icon.svg', '/assets/icone-192.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(NOM).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n !== NOM).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url), f = /^\/r(é|%C3%A9|e)ponses\/?$/i.test(u.pathname) ? '/' : u.pathname;
  if (e.request.method !== 'GET' || u.origin !== location.origin || !FICHIERS.includes(f)) return;
  e.respondWith((async () => {
    const c = await caches.open(NOM);
    const reseau = fetch(f, { cache: 'no-cache' }).then(async r => { if (r.ok) await c.put(f, r.clone()); return r; });
    reseau.catch(() => { });
    const lent = new Promise(r => setTimeout(r, 4000)).then(() => c.match(f)).then(r => r || reseau);
    try { const r = await Promise.race([reseau, lent]); return r.ok ? r : (await c.match(f)) || r; } catch { return (await c.match(f)) || Response.error(); }
  })());
});
// Notifications : le message arrive chiffré, seul cet appareil peut le lire.
self.addEventListener('push', e => {
  let m = {}; try { m = e.data.json(); } catch { }
  e.waitUntil(self.registration.showNotification(m.t || 'Mon tableau de bord', { body: m.b || '', tag: m.g || 'info', icon: '/assets/icone-192.png', badge: '/assets/badge-96.png', lang: 'fr', data: { jour: m.d || '' } }));
});
self.addEventListener('notificationclick', e => {
  e.notification.close(); const jour = e.notification.data?.jour || '';
  e.waitUntil((async () => {
    const l = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (l[0]) { l[0].postMessage({ jour }); return l[0].focus(); }
    return self.clients.openWindow('/#jour=' + jour);
  })());
});
