/* Learning Never Ends — site-wide translation (en, ar, fr, es, zh).
   Include in <head> of every page:  <script src="js/i18n.js?v=1"></script>
   - Language is stored in localStorage 'language' (shared with Home and Settings).
   - Dictionary files js/i18n-<lang>.js map exact English UI text -> translation.
   - Text/attributes are translated as the page is built, and again whenever the page changes.
   - Texts containing {0},{1}… are treated as patterns (e.g. "Welcome, {0}").
   - Arabic switches the page to right-to-left. Text typed by users is never translated.
   API: LNE_I18N.lang, LNE_I18N.t(text,...args), LNE_I18N.setLang('fr')  */
(function () {
  var LANGS = { en: 'English', ar: 'العربية', fr: 'Français', es: 'Español', zh: '中文' };
  var lang = 'en';
  try { lang = localStorage.getItem('language') || 'en'; } catch (e) {}
  if (!LANGS[lang]) lang = 'en';

  var root = document.documentElement;
  root.setAttribute('lang', lang);
  root.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
  try { root.setAttribute('data-page', (location.pathname.split('/').pop() || 'index').replace(/\.html$/, '') || 'index'); } catch (e) {}
  try { var th0 = localStorage.getItem('lne_theme'); if (th0) root.setAttribute('data-theme', th0); } catch (e) {}
  // Visitors (not signed in) get a preview on a few open pages, or a "members only" card (see js/lne-gate.js).
  try {
    if (/^skillstream-(careers|scholarships|games|world|edge)$/.test(root.getAttribute('data-page') || '')) {
      var gSigned = false;
      for (var gi = 0; gi < localStorage.length; gi++) { if (/^sb-.+-auth-token$/.test(localStorage.key(gi))) { gSigned = true; break; } }
      if (!gSigned) document.write('<script src="js/lne-gate.js?v=1"><\/script>');
    }
  } catch (e) {}

  // ---- Card colours: ONE setting for the whole app, changed by an admin only (admin page "Card colours"). ----
  // The choice is kept in the app_settings table (key 'card_colours'). Each phone keeps a copy so pages paint
  // at once, and asks for a fresh copy at most every 10 minutes.
  try {
    var CCP = {
      gold:['#C98A1B','#8A5A0C','#FBEBC2'], teal:['#2A8C9A','#1F6F6B','#D6F0F2'], blue:['#2F5F9E','#244C80','#DCE8FA'],
      green:['#4E8A4F','#3B6E3C','#DFF0DD'], rose:['#B5523B','#8F3C29','#F8DED7'], lavender:['#7A5FB5','#5A3F96','#E8E0F7'],
      mint:['#2F9E73','#1F7552','#D9F5E8'], peach:['#D9772B','#A5561A','#FDE3CF'], sky:['#3A8FC7','#276A9A','#D8EEFC'],
      sand:['#9A7B4F','#6F5733','#EFE6D6'], slate:['#566478','#3E4A5B','#E3E7EE'], pink:['#C2477A','#9A2F5E','#FBDDE8'],
      lime:['#7A9A1F','#566F10','#EAF3CC'], white:['#B8B2A5','#6B6558','#FFFFFF']
    };
    var CCW = {"discover":"discover","discoveries":"discover","edge":"discover","research":"discover","futurewatch":"discover","future-architect":"discover","explore":"discover","opportunities":"discover","jobs":"discover","careers":"discover","scholarships":"discover","hub-discover":"discover","world":"discover","ai-hub":"ai","ai-history":"ai","teacher-ai":"ai","engine":"ai","progress":"progress","profile":"progress","passport":"progress","hub-profile":"progress","mywork":"progress","recognition":"progress","vault":"progress","settings":"progress","community":"community","hub-community":"community","classrooms":"community","messages":"community","leaderboard":"community","school":"community","teachers-directory":"community","family":"community","live-session":"community","shared":"community","showcase":"community"};
    function ccMix(h, t, a) { var r = parseInt(h.substr(1, 2), 16), g = parseInt(h.substr(3, 2), 16), b = parseInt(h.substr(5, 2), 16), T = t ? 255 : 0;
      function m(x) { var v = Math.round(x + (T - x) * a); return ('0' + v.toString(16)).slice(-2); } return '#' + m(r) + m(g) + m(b); }
    function ccTriple(k) { if (CCP[k]) return CCP[k]; if (/^#[0-9a-fA-F]{6}$/.test(k || '')) return [k, ccMix(k, 0, 0.35), ccMix(k, 1, 0.85)]; return null; }
    function ccClean(o) { o = o || {}; var w = {}; try { Object.keys(o.w || {}).forEach(function (k) { if (ccTriple(o.w[k])) w[k] = o.w[k]; }); } catch (e) {}
      return { m: (o.m === 'one' || o.m === 'plain') ? o.m : 'auto', one: ccTriple(o.one) ? o.one : '', w: w }; }
    function ccGet() { try { var o = JSON.parse(localStorage.getItem('lne_cc_app') || '{}') || {}; return ccClean(o.c); } catch (e) { return ccClean(null); } }
    function ccCache(c) { try { localStorage.setItem('lne_cc_app', JSON.stringify({ c: ccClean(c), t: Date.now() })); } catch (e) {} }
    function ccWorld(page) { return CCW[(page || '').replace(/^skillstream-/, '')] || 'home'; }
    function ccPick(c, world) { c = ccClean(c); if (c.m === 'plain') return ['#CDBF9F', '#8A5A0C', '#FFFFFF']; if (c.m === 'auto') return null; return ccTriple(c.w[world]) || (c.m === 'one' ? ccTriple(c.one) : null); }
    function ccApply(cfg) {
      var c = cfg || ccGet(), t = ccPick(c, ccWorld(root.getAttribute('data-page'))), s = root.style;
      if (!t) { s.removeProperty('--wa'); s.removeProperty('--wt'); s.removeProperty('--wf'); }
      else { s.setProperty('--wa', t[0]); s.setProperty('--wt', t[1]); s.setProperty('--wf', t[2]); }
      var st = document.getElementById('lne-cc-css');
      if (t && !st) { st = document.createElement('style'); st.id = 'lne-cc-css'; st.textContent = 'html:not([data-theme="dark"]) .ff-c{background:var(--wf)!important}'; (document.head || root).appendChild(st); }
      if (!t && st && st.parentNode) st.parentNode.removeChild(st);
    }
    function ccFetch() {
      try {
        var raw = JSON.parse(localStorage.getItem('lne_cc_app') || '{}') || {};
        if (raw.t && Date.now() - raw.t < 600000) return;
        var K = 'sb_publishable_mKrbrP7s7BLQgb6u0IQ8xg_wn--izVE';
        fetch('https://vauudtedojtcveiqajlr.supabase.co/rest/v1/app_settings?select=value&key=eq.card_colours', { headers: { apikey: K, Authorization: 'Bearer ' + K } })
          .then(function (r) { return r.ok ? r.json() : null; })
          .then(function (j) { if (!j) return; ccCache(j.length ? j[0].value : null); ccApply(); })
          .catch(function () {});
      } catch (e) {}
    }
    window.LNE_CC = { palette: CCP, get: ccGet, triple: ccTriple, apply: ccApply, cache: ccCache, pick: ccPick, clean: ccClean, world: ccWorld };
    try { localStorage.removeItem('lne_cc'); } catch (e) {}
    ccApply();
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ccFetch); else ccFetch();
  } catch (e) {}
  // Fast repeat opens: a small service worker keeps pages, styles and scripts on the phone (see sw.js).
  try { if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('/sw.js').catch(function () {}); }); } catch (e) {}
  // Google Fonts must not block the first screen: show text at once, swap the font in when it arrives.
  try { new MutationObserver(function (ms) { ms.forEach(function (m) { Array.prototype.forEach.call(m.addedNodes, function (n) {
    if (n.nodeName === 'LINK' && n.rel === 'stylesheet' && /fonts\.googleapis\.com/.test(n.href) && !n.getAttribute('data-lne-async')) {
      n.setAttribute('data-lne-async', '1'); n.media = 'print'; n.onload = function () { n.media = 'all'; };
    } }); }); }).observe(document.documentElement, { childList: true, subtree: true }); } catch (e) {}
  // The Learning Universe look (css/universe.css) is added here so every page gets it without editing each page.
  try { if (!document.getElementById('lneUniverseCss')) { var uv = document.createElement('link'); uv.id = 'lneUniverseCss'; uv.rel = 'stylesheet'; uv.href = 'css/universe.css?v=1'; (document.head || root).appendChild(uv); } } catch (e) {}
  // The sci-fi world (css/scifi.css) sits on top of the Learning Universe look.
  // Lite look (css/lite.css): bigger text, softer cards. Loads last so it wins.
  try { if (!document.getElementById('lneLiteCss')) { var lt = document.createElement('link'); lt.id = 'lneLiteCss'; lt.rel = 'stylesheet'; lt.href = 'css/lite.css?v=18'; (document.head || root).appendChild(lt); } } catch (e) {}
  // Glow: gold glow, cleaner headings (css/glow.css). Loads after the lite look.
  try { if (!document.getElementById('lneGlowCss')) { var gl = document.createElement('link'); gl.id = 'lneGlowCss'; gl.rel = 'stylesheet'; gl.href = 'css/glow.css?v=1'; (document.head || root).appendChild(gl); } } catch (e) {}
  // Same text size everywhere (js/lite.js).
  try { var lj = document.createElement('script'); lj.src = 'js/lite.js?v=2'; lj.defer = true; (document.head || root).appendChild(lj); } catch (e) {}
  // Search button (js/lne-search.js).
  try { var sj = document.createElement('script'); sj.src = 'js/lne-search.js?v=1'; sj.defer = true; (document.head || root).appendChild(sj); } catch (e) {}
  // Daily header colour: one warm palette per weekday (Sunday..Friday; Saturday is the classic brown).
  // Setting in localStorage "lne_daily": daily (default) | classic | 0..5 (a fixed palette). Only the header changes.
  try {
    var DP = [['Amber', '#7A4A0E', '#A8690E'], ['Olive', '#4A4A1E', '#6E7A30'], ['Terracotta', '#7A2E1A', '#B4552F'], ['Plum brown', '#5A2B3E', '#935470'], ['Teal brown', '#1F4A4A', '#357A74'], ['Dark gold', '#5C4310', '#8F6E1C']];
    var DM = 'daily'; try { DM = localStorage.getItem('lne_daily') || 'daily'; } catch (e) {}
    var di = DM === 'daily' ? new Date().getDay() : (DM === 'classic' ? -1 : parseInt(DM, 10));
    window.LNE_DAILY = { P: DP, mode: DM };
    if (di >= 0 && di < DP.length && !document.getElementById('lneDailyCss')) {
      var dg = 'linear-gradient(155deg,' + DP[di][1] + ' 0%,' + DP[di][2] + ' 100%)';
      var dst = document.createElement('style'); dst.id = 'lneDailyCss';
      dst.textContent = 'html:not([data-theme="dark"]) header.top,html[dir="rtl"]:not([data-theme="dark"]) header.top{background-image:var(--uv-star),radial-gradient(120% 90% at 88% 0%,rgba(255,200,90,.28),transparent 55%),' + dg + '!important}html:not([data-theme="dark"]) .hero{background:' + dg + '!important}';
      (document.head || root).appendChild(dst);
    }
  } catch (e) {}
  try { var dj = document.createElement('script'); dj.src = 'js/lne-daily.js?v=1'; dj.defer = true; (document.head || root).appendChild(dj); } catch (e) {}
  // App feel: smooth page change (no white flash) and an optional 'Install the app' card (js/lne-app.js).
  try { var aj = document.createElement('script'); aj.src = 'js/lne-app.js?v=2'; aj.defer = true; (document.head || root).appendChild(aj); } catch (e) {}
  // Slow connection or Data Saver on: switch off animations and big pictures.
  try { var cn = navigator.connection; if (cn && (cn.saveData || /(^|-)2g$|3g/.test(cn.effectiveType || ''))) root.classList.add('lne-lite'); } catch (e) {}
  // Open the connection to the database early.
  try { [['https://vauudtedojtcveiqajlr.supabase.co', true], ['https://cdn.jsdelivr.net', false]].forEach(function (u) { var pc = document.createElement('link'); pc.rel = 'preconnect'; pc.href = u[0]; if (u[1]) pc.crossOrigin = ''; (document.head || root).appendChild(pc); }); } catch (e) {}
  // App icon, home-screen icon and install info (the logo: a gold infinity above an open book).
  try { if (!document.getElementById('lneIcon')) { var hd = document.head || root; [['icon', 'css/favicon2-64.png', 'image/png', 'lneIcon'], ['apple-touch-icon', 'css/apple-touch2.png', '', 'lneIcon2'], ['manifest', 'manifest.json', '', 'lneManifest']].forEach(function (r) { var l = document.createElement('link'); l.id = r[3]; l.rel = r[0]; l.href = r[1]; if (r[2]) l.type = r[2]; hd.appendChild(l); }); if (!document.querySelector('meta[name="theme-color"]')) { var m = document.createElement('meta'); m.name = 'theme-color'; m.content = '#6B3A14'; hd.appendChild(m); } } } catch (e) {}
  try { if (!document.getElementById('lneScifiCss')) { var sf = document.createElement('link'); sf.id = 'lneScifiCss'; sf.rel = 'stylesheet'; sf.href = 'css/scifi.css?v=15'; (document.head || root).appendChild(sf); } } catch (e) {}
  try { if (!document.getElementById('lneWorldJs')) { var wj = document.createElement('script'); wj.id = 'lneWorldJs'; wj.src = 'js/lne-world.js?v=8'; wj.async = true; (document.head || root).appendChild(wj); } } catch (e) {}
  // The page is already in the chosen language: stop the browser's own auto-translate (Chrome) from re-translating it.
  root.setAttribute('translate', 'no');
  if (lang !== 'en') {
    var nt = document.createElement('meta'); nt.name = 'google'; nt.content = 'notranslate';
    (document.head || root).appendChild(nt);
  }

  var api = window.LNE_I18N = {
    lang: lang, langs: LANGS,
    t: function (s) { return s; },
    setLang: function (l) {
      if (!LANGS[l]) return;
      try { localStorage.setItem('language', l); } catch (e) {}
      location.reload();
    }
  };
  var ready = function () { initSwitcher(); };

  /* First visit: let the person choose a language before anything else.
     Shown once, only when no language has ever been saved, nobody is signed in, and it is not a one-tap student link or an admin page.
     Choosing saves 'language' (same key as Settings), so it never shows again. */
  (function () {
    try {
      if (localStorage.getItem('language') || localStorage.getItem('lne_lang_chosen')) return;
      if (/admin/i.test(location.pathname) || /(^|[#&])c=/.test(location.hash)) return;
      if (localStorage.getItem('lne_accounts')) return;
      for (var i = 0; i < localStorage.length; i++) { if (/^sb-.*-auth-token$/.test(localStorage.key(i))) return; }
    } catch (e) { return; }
    var guess = 'en';
    try { var nl = (navigator.language || 'en').slice(0, 2).toLowerCase(); if (LANGS[nl]) guess = nl; } catch (e) {}
    function show() {
      if (document.getElementById('lneLangGate')) return;
      var d = document.createElement('div'); d.id = 'lneLangGate'; d.setAttribute('data-no-i18n', ''); d.setAttribute('translate', 'no'); d.setAttribute('dir', 'ltr');
      d.style.cssText = 'position:fixed;top:0;right:0;bottom:0;left:0;z-index:2147483000;background:linear-gradient(160deg,#6B3A14,#A25A1C);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:24px;overflow:auto;font-family:Inter,system-ui,sans-serif;color:#FBF7EF;text-align:center';
      var h = document.createElement('div'); h.style.cssText = 'font-size:13px;letter-spacing:2px;color:#F7C65A;font-weight:700'; h.textContent = 'LEARNING NEVER ENDS'; d.appendChild(h);
      var q = document.createElement('div'); q.style.cssText = 'font-size:18px;line-height:1.7;margin:4px 0 10px;max-width:320px'; q.textContent = 'Choose your language · اختر لغتك · Choisissez votre langue · Elige tu idioma · 选择语言'; d.appendChild(q);
      var order = [guess].concat(Object.keys(LANGS).filter(function (k) { return k !== guess; }));
      order.forEach(function (k) {
        var b = document.createElement('button'); b.type = 'button'; b.textContent = LANGS[k];
        b.style.cssText = 'width:100%;max-width:320px;min-height:56px;border-radius:16px;border:1.5px solid ' + (k === guess ? '#F7C65A' : 'rgba(255,255,255,.45)') + ';background:' + (k === guess ? 'linear-gradient(180deg,#F7C65A,#D4872A)' : 'rgba(255,255,255,.12)') + ';color:' + (k === guess ? '#4A2810' : '#FBF7EF') + ';font-size:20px;font-weight:700;cursor:pointer';
        b.onclick = function () { try { localStorage.setItem('lne_lang_chosen', '1'); } catch (e) {} if (k === lang) { try { localStorage.setItem('language', k); } catch (e) {} d.remove(); document.documentElement.style.overflow = ''; } else api.setLang(k); };
        d.appendChild(b);
      });
      document.documentElement.style.overflow = 'hidden';
      (document.body || document.documentElement).appendChild(d);
    }
    if (document.body) show(); else document.addEventListener('DOMContentLoaded', show);
  })();

  if (lang !== 'en') {
    document.write('<script src="js/i18n-' + lang + '.js?v=20261234"><\/script>');
    // The data script has run by the time this next one executes (document.write scripts load in order).
    document.write('<script>window.LNE_I18N_START&&window.LNE_I18N_START()<\/script>');
  }
  window.LNE_I18N_START = function () { if (window.LNE_I18N_DATA) start(window.LNE_I18N_DATA); };

  function start(D) {
    var exact = D, prefixes = [], patterns = [];
    Object.keys(D).forEach(function (k) {
      if (/\{\d+\}/.test(k)) {
        var names = [];
        var src = k.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/\{(\d+)\}/g, function (_, n) { names.push(+n); return '\u0001'; });
        src = src.replace(/[{}]/g, '\\$&').replace(/\u0001/g, '(.+?)');
        patterns.push({ re: new RegExp('^' + src + '$', 's'), names: names, out: D[k], len: k.length, lit: k.replace(/\{\d+\}/g, '').length });
      } else if (/[:：]$/.test(k) && k.length > 3) prefixes.push(k);
    });
    patterns.sort(function (a, b) { return b.len - a.len; });
    prefixes.sort(function (a, b) { return b.length - a.length; });
    patterns.sort(function (a, b) { return b.lit - a.lit; });   // most specific pattern first

    function norm(s) { return s.replace(/\s+/g, ' ').trim(); }
    function tr(core, depth) {
      if (exact.hasOwnProperty(core)) return exact[core];
      for (var i = 0; i < patterns.length; i++) {
        var m = patterns[i].re.exec(core);
        if (m) {
          return patterns[i].out.replace(/\{(\d+)\}/g, function (_, n) {
            var j = patterns[i].names.indexOf(+n); var v = j >= 0 ? m[j + 1] : '';
            return depth ? v : tr(v, 1) || v;
          });
        }
      }
      if (!depth) for (var p = 0; p < prefixes.length; p++) {
        var k = prefixes[p];
        if (core.length > k.length && core.indexOf(k) === 0) return exact[k] + ' ' + (tr(core.slice(k.length).trim(), 1) || core.slice(k.length).trim());
      }
      return null;
    }
    function t(s) {
      if (typeof s !== 'string' || !s) return s;
      var core = norm(s);
      if (!core) return s;
      var r = tr(core, 0);
      if (r == null) return s;
      var lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
      return lead + r + trail;
    }
    api.t = function (s) {
      var r = t(s);
      for (var i = 1; i < arguments.length; i++) r = r.replace('{' + (i - 1) + '}', arguments[i]);
      return r;
    };

    var SKIP = { SCRIPT: 1, STYLE: 1, CODE: 1, PRE: 1, TEXTAREA: 1, NOSCRIPT: 1, SVG: 1, PATH: 1 };
    var ATTRS = ['placeholder', 'title', 'aria-label', 'alt'];
    function skipped(el) {
      for (; el && el.nodeType === 1; el = el.parentNode) {
        if (SKIP[el.nodeName.toUpperCase()] || el.hasAttribute('data-no-i18n') || el.isContentEditable === true && el.getAttribute('data-i18n-edit') == null && false) return true;
      }
      return false;
    }
    function doText(n) {
      var v = n.nodeValue;
      if (!v || !/[A-Za-z]/.test(v)) return;
      if (skipped(n.parentNode)) return;
      var r = t(v);
      if (r !== v) n.nodeValue = r;
    }
    function doEl(el) {
      if (el.nodeType !== 1 || SKIP[el.nodeName.toUpperCase()]) return;
      ATTRS.forEach(function (a) {
        var v = el.getAttribute && el.getAttribute(a);
        if (v && !skipped(el)) { var r = t(v); if (r !== v) el.setAttribute(a, r); }
      });
      if (el.nodeName === 'INPUT' && (el.type === 'button' || el.type === 'submit') && el.value) {
        var r2 = t(el.value); if (r2 !== el.value) el.value = r2;
      }
    }
    function walk(node) {
      if (node.nodeType === 3) { doText(node); return; }
      if (node.nodeType !== 1 || SKIP[node.nodeName.toUpperCase()]) return;
      doEl(node);
      for (var c = node.firstChild; c; c = c.nextSibling) walk(c);
    }
    var obs = new MutationObserver(function (muts) {
      obs.disconnect();
      try {
        muts.forEach(function (m) {
          if (m.type === 'characterData') doText(m.target);
          else if (m.type === 'attributes') doEl(m.target);
          else m.addedNodes.forEach(walk);
        });
        if (document.title) { var tt = t(document.title); if (tt !== document.title) document.title = tt; }
      } finally { observe(); }
    });
    function observe() { obs.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS.concat(['value']) }); }
    observe();
    document.addEventListener('DOMContentLoaded', function () { walk(document.body); if (document.title) document.title = t(document.title); });

    // Messages shown by alert / confirm / prompt
    var _a = window.alert, _c = window.confirm, _p = window.prompt;
    window.alert = function (m) { return _a.call(window, t(String(m))); };
    window.confirm = function (m) { return _c.call(window, t(String(m))); };
    window.prompt = function (m, d) { return _p.call(window, t(String(m)), d); };
  }

  function initSwitcher() {
    if (document.getElementById('langSwitcher') || document.getElementById('languageSelect') || document.getElementById('lneLang')) return;
    var s = document.createElement('select');
    s.id = 'lneLang'; s.setAttribute('aria-label', 'Language'); s.setAttribute('data-no-i18n', '');
    Object.keys(LANGS).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = LANGS[k]; if (k === lang) o.selected = true; s.appendChild(o); });
    s.onchange = function () { api.setLang(s.value); };
    document.body.appendChild(s);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();

/* ---------------------------------------------------------------------------
   AI requests: attach the signed-in user's Supabase token to calls to /api/ask-ai
   so the server can verify who is asking (the endpoint now requires a login).
   The token already lives in this browser (Supabase keeps the session in
   localStorage); nothing new is stored and it is only sent to our own server.
   --------------------------------------------------------------------------- */
(function () {
  var origFetch = window.fetch;
  if (!origFetch) return;

  function accessToken() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/^sb-.+-auth-token$/.test(k)) {
          var v = JSON.parse(localStorage.getItem(k));
          var t = v && (v.access_token || (v.currentSession && v.currentSession.access_token));
          if (t) return t;
        }
      }
    } catch (e) {}
    return null;
  }

  window.fetch = function (input, init) {
    try {
      var url = typeof input === 'string' ? input : (input && input.url) || '';
      if (/(^|\/)api\/ask-ai(\?|$)/.test(url)) {
        // Make the AI answer in the language the app is set to (not for JSON/teacher-tool prompts).
        try {
          var NAMES = { ar: 'Arabic', fr: 'French', es: 'Spanish', zh: 'Simplified Chinese' };
          var ln = NAMES[localStorage.getItem('language') || 'en'];
          if (ln && init && typeof init.body === 'string' && !/teacher/i.test(location.pathname)) {
            var bd = JSON.parse(init.body);
            if (bd && typeof bd.prompt === 'string' && !/json/i.test(bd.prompt) && !/^teacher_/.test(bd.feature || '') && bd.prompt.indexOf('[LNE-LANG]') < 0) {
              bd.prompt += '\n\n[LNE-LANG] Write all explanations, instructions, feedback and questions in ' + ln + '. Keep any exact words, labels, markers or formats the task requires unchanged (for example a level word the answer must start with). Keep any text that is being practised, quoted or translated in the language the task needs (for example, practice sentences of a language the student is learning).';
              init = Object.assign({}, init, { body: JSON.stringify(bd) });
            }
          }
        } catch (e) {}
        var t = accessToken();
        if (t) {
          init = init || {};
          var h = new Headers(init.headers || (typeof input !== 'string' && input && input.headers) || {});
          if (!h.has('Authorization')) h.set('Authorization', 'Bearer ' + t);
          init.headers = h;
        }
      }
    } catch (e) {}
    return origFetch.call(this, input, init);
  };
})();

/* ---------------------------------------------------------------------------
   Text size: everyone can make the whole app bigger. Four steps, remembered per device.
   Default is "Large". Uses the browser's page zoom for the whole page so every text, button and card grows together.
   Stored only in this browser (localStorage 'lne_textsize').
   --------------------------------------------------------------------------- */
(function () {
  // Never let the browser zoom the page when a field is focused or while typing.
  function lockZoom() {
    var m = document.querySelector('meta[name=viewport]');
    if (m) { if (!/maximum-scale/.test(m.content)) m.content += ',maximum-scale=1,user-scalable=no'; return true; }
    return false;
  }
  if (!lockZoom()) { var mo = new MutationObserver(function () { if (lockZoom()) mo.disconnect(); }); mo.observe(document.documentElement, { childList: true, subtree: true }); document.addEventListener('DOMContentLoaded', function () { lockZoom(); mo.disconnect(); }); }
  var STEPS = [
    { k: 'n',   z: 1,    label: 'Normal text' },
    { k: 'l',   z: 1.15, label: 'Large text' },
    { k: 'xl',  z: 1.3,  label: 'Extra large text' },
    { k: 'max', z: 1.45, label: 'Maximum text' }
  ];
  function get() {
    var k = 'max';
    try {
      if (localStorage.getItem('lne_textsize_v') !== '2') { localStorage.removeItem('lne_textsize'); localStorage.setItem('lne_textsize_v', '2'); }
      k = localStorage.getItem('lne_textsize') || 'max';
    } catch (e) {}
    for (var i = 0; i < STEPS.length; i++) if (STEPS[i].k === k) return STEPS[i];
    return STEPS[3];
  }
  function apply(step) { document.documentElement.style.zoom = step.z === 1 ? '' : String(step.z); }
  apply(get()); // before the page paints

  function t(s) { try { return (window.LNE_I18N && window.LNE_I18N.t) ? window.LNE_I18N.t(s) : s; } catch (e) { return s; } }
  function build() {
    if (document.getElementById('lneSize')) return;
    var wrap = document.createElement('div');
    wrap.id = 'lneSize'; wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', t('Text size'));
    wrap.style.cssText = 'display:flex;justify-content:center;gap:8px;margin:0 auto 18px;';
    var cur = get();
    STEPS.forEach(function (s, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('data-no-i18n', ''); b.textContent = 'A';
      b.setAttribute('aria-label', t(s.label));
      b.setAttribute('aria-pressed', s.k === cur.k ? 'true' : 'false');
      b.style.cssText = 'font:700 ' + (12 + i * 3) + 'px/1 Inter,system-ui,sans-serif;min-width:44px;min-height:44px;border-radius:12px;cursor:pointer;border:1.5px solid ' +
        (s.k === cur.k ? '#5A3214' : '#E9E2D2') + ';background:' + (s.k === cur.k ? '#5A3214' : '#fff') + ';color:' + (s.k === cur.k ? '#fff' : '#5A3214') + ';';
      b.onclick = function () {
        try { localStorage.setItem('lne_textsize', s.k); } catch (e) {}
        apply(s);
        Array.prototype.forEach.call(wrap.children, function (c, j) {
          var on = j === i;
          c.setAttribute('aria-pressed', on ? 'true' : 'false');
          c.style.background = on ? '#5A3214' : '#fff'; c.style.color = on ? '#fff' : '#5A3214'; c.style.borderColor = on ? '#5A3214' : '#E9E2D2';
        });
      };
      wrap.appendChild(b);
    });
    var sw = document.getElementById('lneLang');
    if (sw && sw.parentNode) sw.parentNode.insertBefore(wrap, sw.nextSibling); else document.body.appendChild(wrap);
  }
  function ready() { setTimeout(build, 0); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
})();
