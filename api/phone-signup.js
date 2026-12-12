// api/phone-signup.js
// A learner signs up with a phone number + password. No SMS is sent and no email is needed.
//   POST { name, phone, password }  ->  { ok:true }  or  { error:'code' }
// How it works: the number is turned into digits (e.g. 249912345678) and the account is made with the
// hidden address <digits>@phone.gshoddow.vercel.app, exactly like teacher-made students use @students...
// Rules:
//   1. Only the LEARNER role can be created here (teachers/parents/admins always use email).
//   2. The number is NOT verified (no SMS) - anyone can type any number. Use only for learner accounts.
//   3. At most 6 sign-ups per hour from one connection (best effort; resets if the server restarts).
// Environment (Vercel, already set): SUPABASE_SERVICE_KEY (or SUPABASE_SERVICE_ROLE_KEY).

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://vauudtedojtcveiqajlr.supabase.co';
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || '';
const DOMAIN = 'phone.gshoddow.vercel.app';

// Same rules as phoneKey() in skillstream-login.html - keep the two identical.
function phoneKey(raw) {
  var s = String(raw || '').trim();
  if (/[a-z@]/i.test(s)) return '';
  var plus = s.charAt(0) === '+';
  s = s.replace(/[\s\-().]/g, '');
  if (!/^\+?\d+$/.test(s)) return '';
  var d = s.replace(/^\+/, ''), local = false;
  if (!plus && d.slice(0, 2) === '00') { d = d.slice(2); plus = true; }
  if (!plus) {
    if (/^0\d{9}$/.test(d)) { d = '249' + d.slice(1); local = true; }
    else if (/^[19]\d{8}$/.test(d)) { d = '249' + d; local = true; }
    else if (d.length < 10) return '';
  }
  return /^[1-9]\d{7,14}$/.test(d) ? d : '';
}

const recent = new Map();
function rateAllowed(id) {
  const now = Date.now();
  const list = (recent.get(id) || []).filter((t) => now - t < 3600000);
  if (list.length >= 6) { recent.set(id, list); return false; }
  list.push(now); recent.set(id, list);
  if (recent.size > 5000) recent.clear();
  return true;
}
function sh() {
  const h = { 'Content-Type': 'application/json', apikey: SERVICE_KEY };
  if (SERVICE_KEY.startsWith('eyJ')) h.Authorization = 'Bearer ' + SERVICE_KEY;
  return h;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const allowed = process.env.ALLOWED_ORIGIN;
  if (allowed) {
    res.setHeader('Access-Control-Allow-Origin', allowed);
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    if (req.method === 'OPTIONS') { res.status(204).end(); return; }
  }
  if (req.method !== 'POST') { res.status(405).json({ error: 'not_allowed' }); return; }
  if (!SERVICE_KEY) { res.status(500).json({ error: 'not_configured' }); return; }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = null; } }
  if (!body || typeof body !== 'object') { res.status(400).json({ error: 'bad_request' }); return; }

  const name = String(body.name || '').replace(/\s+/g, ' ').trim().slice(0, 80);
  const password = String(body.password || '');
  const digits = phoneKey(body.phone);
  if (!name) { res.status(400).json({ error: 'name' }); return; }
  if (!digits) { res.status(400).json({ error: 'phone' }); return; }
  if (password.length < 8 || password.length > 72) { res.status(400).json({ error: 'password' }); return; }

  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'unknown';
  if (!rateAllowed(ip)) { res.status(429).json({ error: 'rate' }); return; }

  try {
    const r = await fetch(SUPABASE_URL + '/auth/v1/admin/users', {
      method: 'POST', headers: sh(),
      body: JSON.stringify({
        email: digits + '@' + DOMAIN, password: password, email_confirm: true,
        user_metadata: { full_name: name, name: name, role: 'student', phone: '+' + digits, signup_method: 'phone' }
      })
    });
    if (r.ok) { res.status(200).json({ ok: true }); return; }
    if (r.status === 422 || r.status === 409) { res.status(409).json({ error: 'exists' }); return; }
    res.status(502).json({ error: 'failed' });
  } catch (e) {
    res.status(502).json({ error: 'failed' });
  }
};
