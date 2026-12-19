/* sw.js — games-only offline helper.
   It saves ONLY the game pages (and the scripts/styles/sounds those pages ask for) on the phone, so they open without a signal.
   Every other page and every request to the database goes straight to the network, as if this file did not exist.
   OFF SWITCH: change ENABLED to false and upload this file again. Phones then delete everything it saved and remove it. */
const ENABLED = true;
const CACHE = 'lne-games-v1';
const GAME_PAGES = ['/skillstream-games.html', '/skillstream-phonics.html'];

function isGamePath(p) {
  if (GAME_PAGES.indexOf(p) >= 0) return true;
  return GAME_PAGES.indexOf(p + '.html') >= 0;
}
function okToSave(u) {
  if (u.origin !== self.location.origin) return false;
  var p = u.pathname;
  return isGamePath(p) || p.indexOf('/js/') === 0 || p.indexOf('/css/') === 0 || p.indexOf('/audio/') === 0;
}

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', e => {
  e.waitUntil((async () => {
    try {
      const keys = await caches.keys();
      await Promise.all(keys.filter(k => !ENABLED || k !== CACHE).map(k => caches.delete(k)));
    } catch (err) {}
    if (!ENABLED) {
      try { await self.registration.unregister(); } catch (err) {}
      try { const cs = await self.clients.matchAll({ type: 'window' }); cs.forEach(c => { try { c.navigate(c.url); } catch (err) {} }); } catch (err) {}
      return;
    }
    try { await self.clients.claim(); } catch (err) {}
  })());
});

async function netFirst(req) {
  const cache = await caches.open(CACHE);
  const cached = await cache.match(req, { ignoreSearch: true });
  const net = fetch(req).then(r => {
    try { if (r && r.status === 200 && r.type === 'basic' && !r.redirected) cache.put(req, r.clone()); } catch (err) {}
    return r;
  });
  if (!cached) return net;                     // nothing saved yet: plain network
  try {
    return await Promise.race([net, new Promise((_, rej) => setTimeout(rej, 3500))]);
  } catch (err) {
    net.catch(() => {});
    return cached;                              // offline or very slow: use the saved copy
  }
}

self.addEventListener('fetch', e => {
  if (!ENABLED) return;
  try {
    const req = e.request;
    if (req.method !== 'GET') return;
    const u = new URL(req.url);
    if (u.origin !== self.location.origin) return;
    let ok = false;
    if (req.mode === 'navigate') ok = isGamePath(u.pathname);
    else { try { ok = isGamePath(new URL(req.referrer).pathname); } catch (err) {} }
    if (!ok) return;                            // not a game: do not touch
    e.respondWith(netFirst(req));
  } catch (err) {}
});

self.addEventListener('message', e => {
  if (!ENABLED || !e.data || e.data.type !== 'lne-cache' || !Array.isArray(e.data.urls)) return;
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    for (const raw of e.data.urls.slice(0, 80)) {
      try {
        const u = new URL(raw, self.location.origin);
        if (!okToSave(u)) continue;
        const r = await fetch(u.pathname + u.search);
        if (r && r.status === 200 && r.type === 'basic' && !r.redirected) await cache.put(u.pathname + u.search, r);
      } catch (err) {}
    }
  })());
});
