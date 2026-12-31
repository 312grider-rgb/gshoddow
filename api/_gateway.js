// api/_gateway.js
// Provider-independent AI gateway. Used by api/ask-ai.js.
// (Files that start with "_" inside /api are NOT published as web endpoints by Vercel.)
//
// Default behaviour is exactly the old one: Groq, same models, same request shape.
//
// Environment variables (all optional except the key of the provider you use):
//   AI_PROVIDER             'groq' (default) or 'compat'
//   AI_FALLBACK_PROVIDER    empty (default = no fallback). 'groq' or 'compat'. ONE extra attempt,
//                           only after a timeout, network error, 5xx or 429. Never loops.
//   AI_TIMEOUT_MS           total time budget for one request, 5000-55000 (default 20000)
//   GROQ_API_KEY            Groq key
//   VISION_MODEL            Groq model used for photos (default qwen/qwen3.8-27b)
//   AI_COMPAT_BASE_URL      any OpenAI-compatible service, e.g. https://host/v1  (own server, Gemini's
//                           OpenAI-compatible endpoint, OpenRouter, ...)
//   AI_COMPAT_API_KEY       its key (server only)
//   AI_COMPAT_MODEL         its text model name
//   AI_COMPAT_VISION_MODEL  its photo model name (leave empty if it cannot read photos)

const GROQ_TEXT_MODEL = 'openai/gpt-oss-120b';

function envNum(name, def, min, max) {
  const n = parseInt(process.env[name], 10);
  return Math.min(max, Math.max(min, Number.isFinite(n) ? n : def));
}

function providerConfig(name) {
  if (name === 'compat') {
    const base = String(process.env.AI_COMPAT_BASE_URL || '').replace(/\/+$/, '');
    return {
      name: 'compat',
      url: base ? base + '/chat/completions' : '',
      key: process.env.AI_COMPAT_API_KEY || '',
      textModel: process.env.AI_COMPAT_MODEL || '',
      visionModel: process.env.AI_COMPAT_VISION_MODEL || '',
      tokenField: 'max_tokens',
      extra: () => ({})
    };
  }
  return {
    name: 'groq',
    url: 'https://api.groq.com/openai/v1/chat/completions',
    key: process.env.GROQ_API_KEY || '',
    textModel: GROQ_TEXT_MODEL,
    visionModel: process.env.VISION_MODEL || 'qwen/qwen3.8-27b',
    tokenField: 'max_completion_tokens',
    // text: we want the final answer, not the reasoning trace. photos: quick answer mode.
    extra: (hasImages) => (hasImages ? { reasoning_effort: 'none' } : { include_reasoning: false })
  };
}

function pick(envName, fallbackName) {
  const v = String(process.env[envName] || '').trim().toLowerCase();
  return v === 'groq' || v === 'compat' ? v : fallbackName;
}

function modelFor(p, hasImages) { return hasImages ? p.visionModel : p.textModel; }

function usable(p, hasImages) {
  return !!(p.key && p.url && modelFor(p, hasImages));
}

// What the caller needs to know before calling (model name for usage records, config state).
function describe(hasImages) {
  const p = providerConfig(pick('AI_PROVIDER', 'groq'));
  return { provider: p.name, model: modelFor(p, hasImages) || '', configured: usable(p, hasImages) };
}

async function callOne(p, o, timeoutMs) {
  const model = modelFor(p, o.hasImages);
  const out = { ok: false, provider: p.name, model: model };
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeoutMs);
  try {
    const content = o.hasImages
      ? [{ type: 'text', text: o.prompt }].concat(o.images.map((u) => ({ type: 'image_url', image_url: { url: u } })))
      : o.prompt;
    const payload = { model: model, messages: [{ role: 'user', content: content }] };
    payload[p.tokenField] = o.maxTokens;
    const response = await fetch(p.url, {
      method: 'POST',
      signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + p.key },
      body: JSON.stringify(Object.assign(payload, p.extra(o.hasImages)))
    });
    let data = null;
    try { data = await response.json(); } catch (e) { data = null; }
    if (!response.ok || !data || data.error) {
      out.status = response.status;
      const msg = data && data.error && (data.error.message || data.error);
      // Log the provider and status only (plus a short provider message). Never the user's prompt.
      console.error('AI provider error:', p.name, response.status, String(msg || '').slice(0, 200));
      if (response.status === 429) out.kind = 'rate_limit';
      else if (o.hasImages && [400, 403, 404].indexOf(response.status) >= 0) out.kind = 'vision_unavailable';
      else if (response.status >= 500) out.kind = 'server';
      else out.kind = 'upstream';
      return out;
    }
    const msgObj = data.choices && data.choices[0] && data.choices[0].message;
    const text = typeof (msgObj && msgObj.content) === 'string' ? msgObj.content.trim() : '';
    out.usage = data.usage || null;
    if (!text) {
      console.error('AI provider returned no content:', p.name, data.choices && data.choices[0] && data.choices[0].finish_reason);
      out.kind = 'empty';
      return out;
    }
    out.ok = true; out.text = text;
    return out;
  } catch (err) {
    if (err && err.name === 'AbortError') { console.error('AI provider timed out:', p.name); out.kind = 'timeout'; }
    else { console.error('AI provider network error:', p.name, err && err.message); out.kind = 'network'; }
    return out;
  } finally {
    clearTimeout(timer);
  }
}

const RETRYABLE = { timeout: 1, network: 1, rate_limit: 1, server: 1 };

// complete({prompt, images, maxTokens}) -> {ok, text, usage, provider, model, fallback}
//                                       or {ok:false, kind, status, provider, model}
// kind: config | timeout | network | rate_limit | vision_unavailable | server | upstream | empty
async function complete(o) {
  o = { prompt: o.prompt, images: o.images || [], maxTokens: o.maxTokens };
  o.hasImages = o.images.length > 0;
  const total = envNum('AI_TIMEOUT_MS', 20000, 5000, 55000);
  const primary = providerConfig(pick('AI_PROVIDER', 'groq'));
  const fbName = pick('AI_FALLBACK_PROVIDER', '');
  const fb = fbName && fbName !== primary.name ? providerConfig(fbName) : null;
  const fbReady = !!(fb && usable(fb, o.hasImages));

  if (!usable(primary, o.hasImages)) {
    console.error('AI provider not configured:', primary.name);
    return { ok: false, kind: 'config', provider: primary.name, model: modelFor(primary, o.hasImages) || '' };
  }
  const started = Date.now();
  // With a fallback, the primary gets 60% of the budget so the total never exceeds AI_TIMEOUT_MS.
  const r = await callOne(primary, o, fbReady ? Math.round(total * 0.6) : total);
  if (r.ok || !fbReady || !RETRYABLE[r.kind]) return r;

  const left = total - (Date.now() - started);
  if (left < 3000) return r;
  const r2 = await callOne(fb, o, left); // one attempt only, never a loop
  if (r2.ok) { r2.fallback = true; return r2; }
  return r; // report the primary's failure
}

module.exports = { complete, describe };
