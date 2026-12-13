// js/lne-gate.js - what a visitor (not signed in) sees on the open pages. Loaded only for visitors (see js/i18n.js).
//   careers, scholarships, games : a "members" card replaces the page (sign up / log in).
//   world, edge                  : the first 3 items are shown, then a sign-up card.
//   world, edge                  : a slim "Create your free account" bar at the top (hidden for the rest of the day when closed).
// This is a convenience in the page, not security: the content stays public data.
(function () {
  var page = (document.documentElement.getAttribute('data-page') || '').replace(/^skillstream-/, '');
  var LOCK = { careers: 1, scholarships: 1, games: 1 };
  var TEASE = { world: 'cards', edge: 'list' };
  var N = 3;
  function el(tag, css, text) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }
  function btn(text, href, solid) {
    var a = el('a', 'display:block;text-align:center;text-decoration:none;font-weight:700;font-size:15px;padding:13px 16px;border-radius:12px;margin-top:10px;' +
      (solid ? 'background:linear-gradient(135deg,#C98A1B,#E4B04A);color:#2B1A05;' : 'background:#fff;color:#141F38;border:1.5px solid #141F38;'), text);
    a.href = href; return a;
  }
  function card(title, text) {
    var c = el('div', 'background:#FFFBF2;border:1.5px solid #C98A1B;border-top:5px solid #C98A1B;border-radius:16px;padding:18px 16px;margin:14px 0;color:#2B2112;text-align:center;');
    c.setAttribute('data-gate', '1');
    c.appendChild(el('div', 'font-size:18px;font-weight:800;color:#141F38;margin-bottom:6px;', title));
    c.appendChild(el('div', 'font-size:14px;line-height:1.55;color:#5A4E3A;', text));
    c.appendChild(btn('Sign up free', 'skillstream-login.html?mode=signup', true));
    c.appendChild(btn('Log in', 'skillstream-login.html', false));
    return c;
  }
  function wrap() { return document.querySelector('.wrap') || document.body; }

  function lockPage() {
    var w = wrap();
    Array.prototype.forEach.call(w.children, function (c) { c.style.display = 'none'; });
    var c = card('Members only', 'Sign up free to open this area. It takes less than a minute, and you can sign up with your phone number.');
    c.appendChild(btn('Back to the visitor page', 'skillstream-visitor.html', false));
    w.insertBefore(c, w.firstChild);
  }

  function nudge() {
    var today = new Date().toISOString().slice(0, 10);
    try { if (localStorage.getItem('lne_gate_nudge') === today) return; } catch (e) {}
    var w = wrap();
    var b = el('div', 'display:flex;align-items:center;gap:10px;background:#141F38;color:#fff;border-radius:14px;padding:10px 12px;margin:0 0 12px;');
    b.setAttribute('data-gate', '1');
    b.appendChild(el('div', 'flex:1;font-size:13.5px;font-weight:600;line-height:1.4;', 'Create your free account'));
    var a = el('a', 'background:linear-gradient(135deg,#C98A1B,#E4B04A);color:#2B1A05;text-decoration:none;font-weight:700;font-size:13px;padding:8px 12px;border-radius:10px;white-space:nowrap;', 'Sign up free');
    a.href = 'skillstream-login.html?mode=signup'; b.appendChild(a);
    var x = el('button', 'background:none;border:0;color:#fff;font-size:20px;line-height:1;cursor:pointer;padding:4px 6px;', '×');
    x.type = 'button'; x.setAttribute('aria-label', 'Close');
    x.onclick = function () { try { localStorage.setItem('lne_gate_nudge', today); } catch (e) {} if (b.parentNode) b.parentNode.removeChild(b); };
    b.appendChild(x); w.insertBefore(b, w.firstChild);
  }

  function tease(id) {
    var box = document.getElementById(id); if (!box) return;
    var cta = card('Sign up free to see more', 'You are seeing a preview. Create a free account to see everything.');
    cta.style.display = 'none'; box.parentNode.insertBefore(cta, box.nextSibling);
    function run() {
      var hidden = 0;
      Array.prototype.forEach.call(box.children, function (c, i) { if (i >= N) { c.style.display = 'none'; hidden++; } });
      cta.style.display = hidden ? 'block' : 'none';
    }
    try { new MutationObserver(run).observe(box, { childList: true }); } catch (e) {}
    run();
  }

  function start() {
    if (LOCK[page]) { lockPage(); return; }
    if (TEASE[page]) { nudge(); tease(TEASE[page]); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
