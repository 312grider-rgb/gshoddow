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

  /* 3) gentle card reveal while scrolling + small celebration.
     Both are skipped when the phone asks for reduced motion, in lite mode, or if the browser lacks IntersectionObserver.
     Cards are never left hidden: a safety timer shows everything after 2.5 seconds. */
  var calm2 = false;
  try { calm2 = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}
  function lite() { return root.classList.contains('lne-lite'); }

  var RVOK = /^(skillstream-dashboard|skillstream-teacher-dashboard|skillstream-progress|skillstream-home|skillstream-hub-[a-z]+|skillstream-discover)\.html$/.test(page);
  if (RVOK && !calm2 && 'IntersectionObserver' in window) {
    var rvSt = document.createElement('style');
    rvSt.textContent = '.lne-rv{opacity:0;transform:translateY(10px)}.lne-rv.lne-in{opacity:1;transform:none;transition:opacity .35s ease,transform .35s ease;transition-delay:var(--rvd,0ms)}';
    (document.head || root).appendChild(rvSt);
    var SEL = '.hub-card,.card,.ins,.nx,.stat,.journey-card,.next-action,.ex-wrap';
    var io = new IntersectionObserver(function (ents) {
      var n = 0;
      ents.forEach(function (en) {
        if (!en.isIntersecting) return;
        var el = en.target; io.unobserve(el);
        el.style.setProperty('--rvd', Math.min(n++ * 45, 270) + 'ms');
        el.classList.add('lne-in');
      });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.05 });
    var marked = 0, timer = null;
    function mark() {
      if (lite()) return;
      var list = document.querySelectorAll(SEL);
      for (var k = 0; k < list.length && marked < 90; k++) {
        var el = list[k];
        if (el.getAttribute('data-rv')) continue;
        el.setAttribute('data-rv', '1'); marked++;
        el.classList.add('lne-rv'); io.observe(el);
      }
    }
    function showAll() {
      var hid = document.querySelectorAll('.lne-rv:not(.lne-in)');
      for (var k = 0; k < hid.length; k++) hid[k].classList.add('lne-in');
    }
    function later() { clearTimeout(timer); timer = setTimeout(function () { mark(); setTimeout(showAll, 2500); }, 120); }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', later); else later();
    window.addEventListener('load', later);
    try { new MutationObserver(later).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  }

  var fxBusy = false;
  window.LNEFx = {
    celebrate: function () {
      try {
        if (calm2 || lite() || fxBusy) return;
        fxBusy = true;
        var box = document.createElement('div');
        box.setAttribute('aria-hidden', 'true');
        box.style.cssText = 'position:fixed;left:0;right:0;top:0;height:0;z-index:9999;pointer-events:none;overflow:visible';
        var cols = ['#F7C65A', '#D4872A', '#FFFBF2', '#2E6F8E', '#8A4B1C'];
        var st2 = document.createElement('style');
        st2.textContent = '@keyframes lneFx{0%{opacity:1;transform:translate(0,0) rotate(0)}100%{opacity:0;transform:translate(var(--fx),var(--fy)) rotate(var(--fr))}}';
        box.appendChild(st2);
        for (var k = 0; k < 18; k++) {
          var s2 = document.createElement('span');
          var ang = (Math.PI * (0.15 + 0.7 * k / 17)), dist = 110 + Math.random() * 150;
          s2.style.cssText = 'position:absolute;left:50%;top:' + Math.round(window.innerHeight * 0.45) + 'px;width:8px;height:12px;border-radius:2px;background:' + cols[k % cols.length] +
            ';--fx:' + Math.round(Math.cos(ang) * dist * (k % 2 ? 1 : -1)) + 'px;--fy:' + Math.round(Math.sin(ang) * dist - 140) + 'px;--fr:' + Math.round(Math.random() * 540 - 270) + 'deg;animation:lneFx 1.1s ease-out forwards';
          box.appendChild(s2);
        }
        document.body.appendChild(box);
        setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); fxBusy = false; }, 1300);
      } catch (e) { fxBusy = false; }
    }
  };
})();
