// api/transcribe.js
// Vercel serverless function: speech-to-text BACKUP for phones whose own speech
// recognition does not work (no Google speech service, in-app browsers, etc.).
// The voice screen only calls this when the phone's built-in recognition fails.
//
//  - Needs a logged-in Supabase user (Authorization: Bearer <access token>).
//  - Sends the short audio clip to Groq Whisper and returns { text }.
//  - Nothing is stored: the clip is forwarded and then discarded.
//  - The Groq key stays on the server (same GROQ_API_KEY already used for AI).
//
// Optional environment variables: STT_MODEL (default whisper-large-v3-turbo),
// STT_TIMEOUT_MS (default 15000), ALLOWED_ORIGIN.

const SUPABASE_URL = process.env.SUPABASE_URL || 'https://vauudtedojtcveiqajlr.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.SUPABASE_ANON_KEY || 'sb_publishable_mKrbrP7s7BLQgb6u0IQ8xg_wn--izVE';
const STT_MODEL = process.env.STT_MODEL || 'whisper-large-v3-turbo';
const TIMEOUT = Math.max(3000, parseInt(process.env.STT_TIMEOUT_MS || '15000', 10) || 15000);
const MAX_B64 = 1400000; // about 1 MB of audio, far more than a 15 second clip
const LANGS = ['en', 'ar', 'fr', 'es', 'zh'];

function extFor(mime) {
  const m = /^audio\/([a-z0-9.+-]+)/i.exec(String(mime || ''));
  if (!m) return null;
  const k = m[1].toLowerCase().replace(/[^a-z0-9-]/g, '');
  const map = { webm: 'webm', ogg: 'ogg', mp4: 'mp4', mpeg: 'mp3', mp3: 'mp3', wav: 'wav', 'x-wav': 'wav', 'x-m4a': 'm4a', aac: 'm4a' };
  return map[k] || null;
}

async function verifyUser(token) {
  try {
    const r = await fetch(SUPABASE_URL + '/auth/v1/user', {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token }
    });
    if (!r.ok) return null;
    const u = await r.json();
    return u && u.id ? u.id : null;
  } catch (e) { return null; }
}

// Safety net per warm server instance (Groq has its own limits too).
const recent = new Map();
function allowed(userId) {
  const now = Date.now();
  const list = (recent.get(userId) || []).filter((t) => now - t < 5 * 60 * 1000);
  if (list.length >= 60) { recent.set(userId, list); return false; }
  list.push(now);
  recent.set(userId, list);
  if (recent.size > 5000) recent.clear();
  return true;
}

module.exports = async (req, res) => {
  const origin = process.env.ALLOWED_ORIGIN;
  if (origin) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') { res.status(200).end(); return; }
  if (req.method !== 'POST') { res.status(405).json({ error: 'Method not allowed' }); return; }

  const key = process.env.GROQ_API_KEY || '';
  if (!key) { res.status(500).json({ error: 'Speech is not configured yet.', code: 'not_configured' }); return; }

  const h = String(req.headers.authorization || '');
  const token = h.startsWith('Bearer ') ? h.slice(7).trim() : '';
  if (!token) { res.status(401).json({ error: 'Please log in to use voice.', code: 'auth_required' }); return; }
  const userId = await verifyUser(token);
  if (!userId) { res.status(401).json({ error: 'Your session has expired. Please log in again.', code: 'auth_required' }); return; }

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  body = body || {};
  const b64 = body.audio;
  const ext = extFor(body.mime);
  if (typeof b64 !== 'string' || !b64 || b64.length > MAX_B64 || !/^[A-Za-z0-9+\/=]+$/.test(b64) || !ext) {
    res.status(400).json({ error: 'The recording could not be used.', code: 'bad_audio' });
    return;
  }
  if (!allowed(userId)) { res.status(429).json({ error: 'Too many voice requests. Please wait a few minutes.', code: 'rate_limited' }); return; }

  let buf;
  try { buf = Buffer.from(b64, 'base64'); } catch (e) { buf = null; }
  if (!buf || buf.length < 500) { res.status(400).json({ error: 'The recording was too short.', code: 'bad_audio' }); return; }

  const form = new FormData();
  form.append('file', new Blob([buf], { type: String(body.mime).split(';')[0] }), 'voice.' + ext);
  form.append('model', STT_MODEL);
  form.append('response_format', 'json');
  form.append('temperature', '0');
  const lang = String(body.lang || '').slice(0, 2).toLowerCase();
  if (LANGS.indexOf(lang) >= 0) form.append('language', lang);

  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), TIMEOUT);
  try {
    const r = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key },
      body: form,
      signal: ctl.signal
    });
    if (!r.ok) {
      console.error('stt upstream status', r.status);
      // Do not forward provider details to the browser.
      res.status(r.status === 429 ? 429 : 502).json({ error: 'Speech could not be read right now.', code: 'upstream_error' });
      return;
    }
    const data = await r.json();
    const text = data && typeof data.text === 'string' ? data.text.trim().slice(0, 1000) : '';
    res.status(200).json({ text: text });
  } catch (err) {
    const timeout = err && err.name === 'AbortError';
    console.error('stt error', timeout ? 'timeout' : (err && err.message));
    res.status(timeout ? 504 : 502).json({ error: 'Speech could not be read right now.', code: timeout ? 'timeout' : 'upstream_error' });
  } finally {
    clearTimeout(timer);
  }
};
