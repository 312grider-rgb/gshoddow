/* lne-app.js: makes the site feel more like an app.
   1) Smooth page change: a short cross-fade between pages while the bottom bar stays still (browsers that support it; others ignore it).
   2) A small "Install the app" card on main pages, shown once in a while, only when the phone allows installing.
   Safe by design: no saved copies, no service worker, nothing stored except one "not now" date. */
(function () {
  'use strict';
  var root = document.documentElement;
  var T = function (s) { try { return (window.LNE_I18N && LNE_I18N.t) ? LNE_I18N.t(s) : s; } catch (e) { return s; } };

  /* 1) smooth page change */
  try {
    var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!calm && !root.classList.contains('lne-lite') && !document.getElementById('lneVt')) {
      var st = document.createElement('style'); st.id = 'lneVt';
      st.textContent = '@view-transition{navigation:auto}' +
        '.ln-bottom-nav{view-transition-name:lne-nav}' +
        '::view-transition-group(root){animation-duration:.16s}';
      (document.head || root).appendChild(st);
    }
  } catch (e) {}

  /* 2) install card */
  var page = (location.pathname.split('/').pop() || '').toLowerCase();
  var OK = /^(skillstream-home|skillstream-hub-[a-z]+|skillstream-discover)\.html$/.test(page);
  var deferred = null, card = null;
  function standalone() {
    try { return (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true; } catch (e) { return false; }
  }
  function snoozed() {
    try { var d = +localStorage.getItem('lne_install_snooze') || 0; return Date.now() - d < 14 * 864e5; } catch (e) { return false; }
  }
  function snooze() { try { localStorage.setItem('lne_install_snooze', String(Date.now())); } catch (e) {} }
  function hide() { if (card && card.parentNode) card.parentNode.removeChild(card); card = null; }
  function show() {
    if (card || !deferred || !OK || standalone() || snoozed()) return;
    card = document.createElement('div');
    card.setAttribute('role', 'dialog');
    card.style.cssText = 'position:fixed;left:12px;right:12px;bottom:92px;z-index:9998;background:#FFFBF2;color:#5A3214;border:1.5px solid #D4872A;border-radius:18px;padding:12px 14px;box-shadow:0 12px 30px -10px rgba(90,50,20,.55);font:600 14px/1.45 Inter,system-ui,sans-serif;max-width:520px;margin:0 auto';
    var tx = document.createElement('div'); tx.textContent = T('Install the app for a faster, full-screen experience'); card.appendChild(tx);
    var row = document.createElement('div'); row.style.cssText = 'display:flex;gap:8px;margin-top:10px';
    var yes = document.createElement('button'); yes.type = 'button'; yes.textContent = T('Install');
    yes.style.cssText = 'flex:1;border:0;border-radius:12px;padding:11px;font:700 14px Inter,system-ui,sans-serif;background:linear-gradient(#F7C65A,#D4872A);color:#4a2a0c;cursor:pointer';
    var no = document.createElement('button'); no.type = 'button'; no.textContent = T('Not now');
    no.style.cssText = 'flex:1;border:1.5px solid #E7D3B0;border-radius:12px;padding:11px;font:700 14px Inter,system-ui,sans-serif;background:transparent;color:#5A3214;cursor:pointer';
    yes.onclick = function () {
      var d = deferred; deferred = null; hide();
      try { d.prompt(); if (d.userChoice) d.userChoice.then(function (c) { if (!c || c.outcome !== 'accepted') snooze(); }); } catch (e) { snooze(); }
    };
    no.onclick = function () { snooze(); hide(); };
    row.appendChild(yes); row.appendChild(no); card.appendChild(row);
    document.body.appendChild(card);
  }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); deferred = e;
    if (OK && !standalone() && !snoozed()) setTimeout(show, 6000); // not in the first seconds
  });
  window.addEventListener('appinstalled', function () { deferred = null; hide(); });
  window.LNE_INSTALL = { canInstall: function () { return !!deferred && !standalone(); }, ask: function () { if (deferred) { var d = deferred; deferred = null; try { d.prompt(); } catch (e) {} } } };
})();
