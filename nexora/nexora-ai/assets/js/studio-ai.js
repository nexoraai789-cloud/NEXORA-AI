/*
  NEXORA AI — live test client for AI Studio (window.NexoraAI)
  ---------------------------------------------------------------------------
  Calls the secure same-origin endpoint /api/chat. The AI provider key stays
  on the server and is never sent to the browser.

  If the endpoint is missing or not configured, the Studio keeps using its
  local demo reply. The user can always pick the local demo in the test area.
*/
(function () {
  'use strict';

  const CFG = (window.NEXORA_CONFIG && window.NEXORA_CONFIG.ai) || {};
  const ENDPOINT = String(CFG.endpoint || '/api/chat');
  const TIMEOUT_MS = Number(CFG.timeoutMs || 45000);
  const MODE_KEY = 'nexora.studio.aimode.v1';

  let statusPromise = null;
  let status = { configured: false, provider: '', model: '', checked: false };

  async function requestJson(method, body, timeoutMs) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const options = {
        method: method,
        cache: 'no-store',
        headers: { accept: 'application/json' },
        signal: controller.signal
      };
      if (body !== undefined) {
        options.headers['content-type'] = 'application/json';
        options.body = JSON.stringify(body);
      }
      const res = await fetch(ENDPOINT, options);
      let data = {};
      try { data = await res.json(); } catch (error) { data = {}; }
      return { ok: res.ok, status: res.status, data: data && typeof data === 'object' ? data : {} };
    } catch (error) {
      return { ok: false, status: 0, data: {}, aborted: !!(error && error.name === 'AbortError') };
    } finally {
      clearTimeout(timer);
    }
  }

  function probe() {
    if (!statusPromise) {
      statusPromise = requestJson('GET', undefined, 8000).then((result) => {
        const data = result.data || {};
        status = {
          configured: !!(result.ok && data.configured),
          provider: result.ok && typeof data.provider === 'string' ? data.provider : '',
          model: result.ok && typeof data.model === 'string' ? data.model : '',
          checked: true
        };
        return status;
      });
    }
    return statusPromise;
  }

  function preferredMode() {
    try { return window.localStorage.getItem(MODE_KEY) === 'demo' ? 'demo' : 'live'; }
    catch (error) { return 'live'; }
  }

  function setMode(mode) {
    try { window.localStorage.setItem(MODE_KEY, mode === 'demo' ? 'demo' : 'live'); }
    catch (error) { /* ignore */ }
  }

  async function chat(payload) {
    const result = await requestJson('POST', payload, TIMEOUT_MS);
    const data = result.data || {};
    if (result.ok && typeof data.reply === 'string' && data.reply.trim()) {
      return {
        ok: true,
        reply: data.reply.trim(),
        model: typeof data.model === 'string' ? data.model : '',
        provider: typeof data.provider === 'string' ? data.provider : ''
      };
    }
    let code = 'upstream_error';
    if (result.status === 0) code = result.aborted ? 'timeout' : 'network_error';
    else if (data.error === 'not_configured') code = 'not_configured';
    else if (data.error === 'rate_limited') code = 'rate_limited';
    else if (data.error === 'bad_request') code = 'bad_request';
    else if (data.error === 'timeout') code = 'timeout';
    else if (data.error === 'forbidden') code = 'forbidden';
    return { ok: false, code: code, status: result.status };
  }

  window.NexoraAI = {
    endpoint: ENDPOINT,
    probe: probe,
    chat: chat,
    preferredMode: preferredMode,
    setMode: setMode,
    get status() { return status; }
  };
})();
