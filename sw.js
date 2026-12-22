// Service worker: guarda la app en el dispositivo para usarla sin conexión.
// Al publicar una nueva versión, sube el número de VERSION.
const VERSION = 'registro-uci-v9.1';
const FILES = ['./', './index.html', './manifest.webmanifest', './icon-180.png', './icon-192.png', './icon-512.png'];
// Lectores de foto y PDF: pesan unos 8 MB y casi nunca cambian, así que se guardan aparte y se descargan una sola vez.
const LIBS = 'registro-uci-lectores-1';
const LIB_RX = /\/(ocr-[a-z.]+\.js|spa\.traineddata\.gz|pdf(\.worker)?\.min\.js)$/;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== LIBS).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
// Red primero (para recibir actualizaciones); si no hay conexión, usa la copia guardada.
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin) return;
  if (LIB_RX.test(url.pathname)) {
    e.respondWith(caches.open(LIBS).then(async c => {
      const hit = await c.match(e.request); if (hit) return hit;
      const r = await fetch(e.request); if (r.ok) await c.put(e.request, r.clone()); return r;
    }));
    return;
  }
  e.respondWith(
    fetch(e.request).then(r => {
      if (r.ok) { const copy = r.clone(); caches.open(VERSION).then(c => c.put(e.request, copy)); }
      return r;
    }).catch(() => caches.match(e.request, {ignoreSearch: true}).then(r => r || caches.match('./index.html')))
  );
});
