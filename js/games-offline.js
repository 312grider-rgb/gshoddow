/* js/games-offline.js — game pages ask the phone to keep themselves for offline play (works with sw.js, games only). */
(function () {
  if (!('serviceWorker' in navigator)) return;
  if (location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  function urls() {
    var s = {}; s[location.pathname] = 1;
    try { (performance.getEntriesByType('resource') || []).forEach(function (r) {
      try { var u = new URL(r.name); if (u.origin === location.origin) s[u.pathname + u.search] = 1; } catch (e) {}
    }); } catch (e) {}
    return Object.keys(s);
  }
  function badge() {
    setTimeout(function () {
      try { caches.open('lne-games-v1').then(function (c) { return c.match(location.pathname, { ignoreSearch: true }); })
        .then(function (r) { var b = document.getElementById('offBadge'); if (r && b) b.hidden = false; }).catch(function () {}); } catch (e) {}
    }, 2500);
  }
  function send() {
    try {
      navigator.serviceWorker.register('/sw.js').catch(function () {});
      navigator.serviceWorker.ready.then(function (reg) {
        if (reg && reg.active) reg.active.postMessage({ type: 'lne-cache', urls: urls() });
        badge();
      }).catch(function () {});
    } catch (e) {}
  }
  if (document.readyState === 'complete') setTimeout(send, 1200);
  else window.addEventListener('load', function () { setTimeout(send, 1500); });
})();
