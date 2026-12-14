// js/lne-offline.js - write now, sync later. NO service worker.
// If the signal drops while a learner saves something, the change is kept on the phone and sent
// automatically when the connection returns. It also keeps a copy of the last list that was loaded.
//   LNE_OFF.run(sb, uid, {t:'insert'|'update'|'delete'|'upsert', table, id, row[, conflict]})  -> {error, queued}
//   (conflict = the columns that identify a row for an upsert, default 'id'; row may be a list of rows)
//   LNE_OFF.flush(sb, uid)       -> sends everything waiting (called on 'online' and on page open)
//   LNE_OFF.pending(uid, table)  -> operations still waiting for that table
//   LNE_OFF.isNet(error)         -> true when the error is only a lost connection
//   LNE_OFF.cacheSet/cacheGet(uid, key[, value])
// Only a lost connection is queued. A real refusal from the server (for example a rule) is returned as an error.
(function () {
  var MAX = 300, TRIES = 5, busy = false;
  function K(uid) { return 'lne_offq_' + uid; }
  function read(uid) { try { var a = JSON.parse(localStorage.getItem(K(uid)) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function write(uid, a) { try { localStorage.setItem(K(uid), JSON.stringify(a.slice(-MAX))); return true; } catch (e) { return false; } }
  function isNet(err) {
    if (!err) return false;
    var m = String(err.message || err).toLowerCase();
    return /failed to fetch|networkerror|load failed|network request failed|fetch failed/.test(m) || (navigator.onLine === false && !err.code);
  }
  function uuid() {
    try { if (window.crypto && crypto.randomUUID) return crypto.randomUUID(); } catch (e) {}
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); });
  }
  async function exec(sb, op) {
    try {
      var q = sb.from(op.table);
      if (op.t === 'insert') return await q.insert(op.row);
      if (op.t === 'upsert') return await q.upsert(op.row, { onConflict: op.conflict || 'id' });
      if (op.t === 'update') return await q.update(op.row).eq('id', op.id);
      if (op.t === 'delete') return await q.delete().eq('id', op.id);
      return { error: { message: 'unknown operation' } };
    } catch (e) { return { error: { message: String(e && e.message || e) } }; }
  }
  async function run(sb, uid, op) {
    if (!uid) return exec(sb, op);
    // Deleting something that is still waiting to be sent: just forget it.
    if (op.t === 'delete') {
      var q0 = read(uid), i = -1;
      for (var j = 0; j < q0.length; j++) { if (q0[j].table === op.table && q0[j].id === op.id && q0[j].t === 'insert') { i = j; break; } }
      if (i >= 0) { q0 = q0.filter(function (o) { return !(o.table === op.table && o.id === op.id); }); write(uid, q0); return { error: null, queued: true }; }
    }
    var r = await exec(sb, op);
    if (r && r.error && isNet(r.error)) {
      var q = read(uid); q.push({ t: op.t, table: op.table, id: op.id || null, row: op.row || null, conflict: op.conflict || null, n: 0, at: Date.now() });
      if (write(uid, q)) return { error: null, queued: true };
    }
    return r;
  }
  async function flush(sb, uid) {
    if (busy || !uid) return { sent: 0, left: read(uid).length };
    busy = true; var sent = 0;
    try {
      var q = read(uid);
      while (q.length) {
        var op = q[0], r = await exec(sb, op);
        if (r && r.error) {
          if (isNet(r.error)) break;                                   // still offline: try again later
          var dup = op.t === 'insert' && (r.error.code === '23505' || /duplicate key/i.test(r.error.message || ''));
          if (!dup) { op.n = (op.n || 0) + 1; if (op.n < TRIES) { q.push(q.shift()); write(uid, q); if (q.every(function (o) { return (o.n || 0) > 0; })) break; continue; } }
        } else { sent++; }
        q.shift(); write(uid, q);
      }
    } finally { busy = false; }
    var left = read(uid).length;
    if (sent) { try { window.dispatchEvent(new CustomEvent('lne-offline-synced', { detail: { sent: sent, left: left } })); } catch (e) {} }
    return { sent: sent, left: left };
  }
  function pending(uid, table) { return read(uid).filter(function (o) { return !table || o.table === table; }); }
  function cacheSet(uid, key, val) { try { localStorage.setItem('lne_cache_' + uid + '_' + key, JSON.stringify(val)); } catch (e) {} }
  function cacheGet(uid, key) { try { var s = localStorage.getItem('lne_cache_' + uid + '_' + key); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function init(sb, uid) {
    if (!uid) return;
    flush(sb, uid);
    window.addEventListener('online', function () { flush(sb, uid); });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) flush(sb, uid); });
  }
  window.LNE_OFF = { run: run, flush: flush, pending: pending, isNet: isNet, uuid: uuid, cacheSet: cacheSet, cacheGet: cacheGet, init: init };
})();
