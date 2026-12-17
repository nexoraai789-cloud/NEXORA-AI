/*
  NEXORA AI — secure AI test endpoint (Netlify Function, ESM)
  ---------------------------------------------------------------------------
  GET  /api/chat   -> { configured, provider, model }  (no key is ever returned)
  POST /api/chat   -> { reply, model, provider }

  The AI provider key comes from server environment variables only:
    AI_API_KEY    required, keeps the key on the server
    AI_API_URL    optional, default https://api.openai.com/v1/chat/completions
    AI_MODEL      optional, default gpt-4o-mini
    AI_PROVIDER   optional label shown in the Studio, e.g. openai / openrouter
    AI_MODEL_MAP  optional JSON map: Studio model id -> provider model id
    AI_MAX_TOKENS optional, default 600
    AI_TEMPERATURE optional, default 0.7
    AI_TIMEOUT_MS optional, default 45000

  Any OpenAI-compatible "chat completions" API works (OpenAI, OpenRouter, Groq,
  Mistral, Together, Gemini compatibility endpoint...). The browser never sees
  the key. See docs/STUDIO-AI.md for setup.
*/

const DEFAULT_API_URL = 'https://api.openai.com/v1/chat/completions';
const DEFAULT_MODEL = 'gpt-4o-mini';
const MAX_BODY = 128 * 1024;
const MAX_MESSAGE = 2000;
const MAX_HISTORY = 10;
const MAX_INSTRUCTIONS = 6000;
const MAX_REF_TOTAL = 12000;
const MAX_REFS = 5;
const RATE_LIMIT = 15;
const RATE_WINDOW_MS = 60 * 1000;
const rateBuckets = new Map();

function json(data, status, extraHeaders) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: Object.assign(
      {
        'content-type': 'application/json; charset=utf-8',
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff'
      },
      extraHeaders || {}
    )
  });
}

function clean(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function clampNumber(value, fallback, min, max) {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function providerConfig(env) {
  const key = String(env.AI_API_KEY || '').trim();
  const apiUrl = String(env.AI_API_URL || DEFAULT_API_URL).trim() || DEFAULT_API_URL;
  const model = String(env.AI_MODEL || DEFAULT_MODEL).trim() || DEFAULT_MODEL;
  const label = String(env.AI_PROVIDER || 'openai-compatible').trim() || 'openai-compatible';
  let modelMap = {};
  try {
    const parsed = JSON.parse(String(env.AI_MODEL_MAP || '{}'));
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) modelMap = parsed;
  } catch (error) {
    console.warn('chat: AI_MODEL_MAP is not valid JSON, ignoring it.');
  }
  return {
    configured: !!key && !/^YOUR_/i.test(key),
    key: key,
    apiUrl: apiUrl,
    model: model,
    label: label,
    modelMap: modelMap,
    maxTokens: clampNumber(env.AI_MAX_TOKENS, 600, 64, 2048),
    temperature: clampNumber(env.AI_TEMPERATURE, 0.7, 0, 2),
    timeoutMs: clampNumber(env.AI_TIMEOUT_MS, 45000, 5000, 90000)
  };
}

function clientIp(request) {
  return (
    request.headers.get('x-nf-client-connection-ip') ||
    String(request.headers.get('x-forwarded-for') || '').split(',')[0].trim() ||
    'unknown'
  );
}

function rateLimited(ip) {
  const now = Date.now();
  const bucket = rateBuckets.get(ip);
  if (!bucket || now - bucket.start > RATE_WINDOW_MS) {
    rateBuckets.set(ip, { start: now, count: 1 });
    if (rateBuckets.size > 500) {
      for (const [key, value] of rateBuckets) {
        if (now - value.start > RATE_WINDOW_MS) rateBuckets.delete(key);
      }
    }
    return false;
  }
  bucket.count += 1;
  return bucket.count > RATE_LIMIT;
}

function sameOrigin(request) {
  // Browsers mark same-origin requests. This also works behind a preview proxy
  // that rewrites the Host header. Cross-site browser requests are rejected.
  const fetchSite = String(request.headers.get('sec-fetch-site') || '').toLowerCase();
  if (fetchSite === 'same-origin') return true;
  if (fetchSite === 'cross-site') return false;
  const origin = request.headers.get('origin');
  if (!origin) return true;
  try {
    const parsed = new URL(origin);
    const hosts = [request.headers.get('host'), request.headers.get('x-forwarded-host')]
      .filter(Boolean)
      .map((h) => String(h).split(',')[0].trim());
    const ok = hosts.length === 0 || hosts.indexOf(parsed.host) !== -1;
    if (!ok) console.warn('chat: origin rejected', origin, 'hosts=', hosts.join('|'), 'fetchSite=', fetchSite || 'none');
    return ok;
  } catch (error) {
    return false;
  }
}

function systemPrompt(assistant) {
  const a = assistant && typeof assistant === 'object' ? assistant : {};
  const name = clean(a.name, 80) || 'AI assistant';
  const persona = clean(a.persona, 200);
  const task = clean(a.task, 200);
  const greeting = clean(a.greeting, 200);
  const instructions = clean(a.instructions, MAX_INSTRUCTIONS);
  const lines = [];
  lines.push('You are ' + name + ', a custom AI assistant.');
  if (persona) lines.push('Persona: ' + persona + '.');
  if (task) lines.push('Main task: ' + task + '.');
  if (greeting) lines.push('Your opening greeting is: ' + greeting);
  if (instructions) lines.push('Instructions you must follow:\n' + instructions);

  const rawRefs = Array.isArray(a.references) ? a.references.slice(0, MAX_REFS) : [];
  let budget = MAX_REF_TOTAL;
  const refs = [];
  for (const ref of rawRefs) {
    if (!ref || budget <= 0) continue;
    const text = clean(ref.text, Math.min(6000, budget));
    if (!text) continue;
    budget -= text.length;
    refs.push((clean(ref.name, 120) || 'Reference') + ':\n' + text);
  }
  if (refs.length) {
    lines.push('Reference material. Use it when it helps. Do not invent facts that are not in it:\n\n' + refs.join('\n\n'));
  }
  lines.push('Answer in the language of the user\'s last message unless the instructions say otherwise. Keep the reply clear and practical.');
  return lines.join('\n\n');
}

function buildMessages(body) {
  const assistant = body.assistant && typeof body.assistant === 'object' ? body.assistant : {};
  const message = clean(body.message, MAX_MESSAGE);
  if (!message) return null;
  const out = [{ role: 'system', content: systemPrompt(assistant) }];
  const history = Array.isArray(body.history) ? body.history.slice(-MAX_HISTORY) : [];
  for (const item of history) {
    if (!item) continue;
    const role = item.role === 'assistant' ? 'assistant' : (item.role === 'user' ? 'user' : '');
    const content = clean(item.text, MAX_MESSAGE);
    if (role && content) out.push({ role: role, content: content });
  }
  out.push({ role: 'user', content: message });
  return out;
}

function replyText(content) {
  if (typeof content === 'string') return content.trim();
  if (Array.isArray(content)) {
    return content.map((part) => (part && typeof part === 'object' ? String(part.text || '') : '')).join('').trim();
  }
  return '';
}

async function handleStatus(env) {
  const cfg = providerConfig(env);
  return json({
    configured: cfg.configured,
    provider: cfg.configured ? cfg.label : '',
    model: cfg.configured ? cfg.model : ''
  });
}

async function handleChat(request, env) {
  const cfg = providerConfig(env);
  if (!cfg.configured) {
    return json({ error: 'not_configured', message: 'Live AI is not configured on the server.' }, 503);
  }
  if (!sameOrigin(request)) {
    return json({ error: 'forbidden', message: 'This endpoint accepts requests from the NEXORA site only.' }, 403);
  }
  const ip = clientIp(request);
  if (rateLimited(ip)) {
    return json({ error: 'rate_limited', message: 'Too many test messages. Wait a minute and try again.' }, 429);
  }

  const declared = Number(request.headers.get('content-length') || 0);
  if (declared && declared > MAX_BODY) {
    return json({ error: 'bad_request', message: 'The request is too large.' }, 413);
  }
  let raw = '';
  try {
    raw = await request.text();
  } catch (error) {
    return json({ error: 'bad_request', message: 'The request body could not be read.' }, 400);
  }
  if (raw.length > MAX_BODY) {
    return json({ error: 'bad_request', message: 'The request is too large.' }, 413);
  }
  let body;
  try {
    body = JSON.parse(raw || '{}');
  } catch (error) {
    return json({ error: 'bad_request', message: 'The request must be JSON.' }, 400);
  }
  const messages = buildMessages(body && typeof body === 'object' ? body : {});
  if (!messages) {
    return json({ error: 'bad_request', message: 'Write a test message first.' }, 400);
  }

  const studioModelId = clean(body.assistant && body.assistant.modelId, 60);
  const mapped = studioModelId && typeof cfg.modelMap[studioModelId] === 'string' ? cfg.modelMap[studioModelId].trim() : '';
  const model = mapped || cfg.model;

  if (typeof fetch !== 'function') {
    return json({ error: 'server_error', message: 'This server runtime does not support fetch.' }, 500);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), cfg.timeoutMs);
  try {
    const upstream = await fetch(cfg.apiUrl, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json',
        authorization: 'Bearer ' + cfg.key
      },
      body: JSON.stringify({
        model: model,
        messages: messages,
        temperature: cfg.temperature,
        max_tokens: cfg.maxTokens
      }),
      signal: controller.signal
    });
    const text = await upstream.text();
    if (!upstream.ok) {
      console.error('chat: upstream error', upstream.status, text.slice(0, 400));
      return json({ error: 'upstream_error', message: 'The AI provider returned an error.' }, 502);
    }
    let data;
    try { data = JSON.parse(text); } catch (error) {
      console.error('chat: upstream returned invalid JSON');
      return json({ error: 'upstream_error', message: 'The AI provider returned an invalid reply.' }, 502);
    }
    const reply = replyText(data && data.choices && data.choices[0] && data.choices[0].message ? data.choices[0].message.content : '');
    if (!reply) {
      return json({ error: 'upstream_error', message: 'The AI provider returned an empty reply.' }, 502);
    }
    return json({
      reply: reply.slice(0, 8000),
      model: (data && typeof data.model === 'string' && data.model) || model,
      provider: cfg.label
    });
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return json({ error: 'timeout', message: 'The AI model took too long to reply.' }, 504);
    }
    console.error('chat: request failed', error && error.message ? error.message : error);
    return json({ error: 'network_error', message: 'Could not reach the AI provider.' }, 502);
  } finally {
    clearTimeout(timer);
  }
}

export default async function handler(request, context) {
  const env = (context && context.env) || process.env;
  if (!request || typeof request.method !== 'string') return json({ error: 'bad_request' }, 400);
  if (request.method === 'GET' || request.method === 'HEAD') return handleStatus(env);
  if (request.method === 'POST') return handleChat(request, env);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: { allow: 'GET, POST, OPTIONS' } });
  return json({ error: 'method_not_allowed', message: 'Method not allowed.' }, 405, { allow: 'GET, POST, OPTIONS' });
}
