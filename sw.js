// Works without a signal after the first visit. Always tries the network first, so updates arrive at once.
const V = 'nyala-10';
const FILES = ['index.html', 'buka.html', 'jari.html', 'mundur.html', 'foto.html', 'lukis.html', 'manifest.webmanifest', 'css/nyala.css', 'css/depan.css', 'css/buka.css', 'css/jari.css', 'css/mundur.css', 'css/foto.css', 'css/lukis.css',
  ...['gl', 'glyphs', 'paint', 'sky', 'fireworks', 'audio', 'lagu', 'natal', 'show', 'payload', 'padat', 'loop', 'buka', 'depan', 'ground', 'hukuman', 'jari', 'jam', 'angka', 'pesta', 'mundur', 'wajah', 'percik', 'contoh', 'potret', 'video', 'foto', 'titip', 'jejak', 'cahaya', 'lukis'].map((f) => `js/${f}.js`),
  'fonts/alfa-slab-one.woff2', 'fonts/permanent-marker.woff2', 'fonts/barlow-500.woff2', 'fonts/barlow-700.woff2', 'img/ikon.svg', 'img/ikon-192.png'];
// One name per page: /buka.html, /buka and /buka?lihat are the same thing (some hosts drop the .html).
const key = (url) => { const u = new URL(url); return u.origin + u.pathname.replace(/\.html$/, '').replace(/\/index$/, '/'); };
// A saved page must not remember that it came through a redirect, or the browser refuses it later.
const plain = async (r) => new Response(await r.blob(), { status: r.status, headers: r.headers });
self.addEventListener('install', (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then((c) => Promise.all(FILES.map(async (f) => { const u = new URL(f, self.registration.scope), r = await fetch(u, { cache: 'reload' }); if (!r.ok) throw new Error(f); await c.put(key(u), await plain(r)); }))));
});
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('nyala-') && n !== V).map((n) => caches.delete(n)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || /\/api\/|\/kirim(\.html)?$|\/js\/kirim\.js$/.test(u.pathname)) return; // photos of friends and the locked greeting maker are never kept here
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok && r.status === 200) { const c = r.clone(); e.waitUntil(plain(c).then((p) => caches.open(V).then((k) => k.put(key(u), p))).catch(() => {})); }
    return r;
  }).catch(() => caches.match(key(u)).then((r) => r || Response.error())));
});
