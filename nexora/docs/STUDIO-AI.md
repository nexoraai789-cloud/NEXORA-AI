# NEXORA AI Studio — live AI test endpoint

The Studio test area can answer with a real AI model through a small server endpoint. The browser calls `/api/chat` on the same site. The server adds the AI provider key and calls the provider. The key never reaches the browser.

If the key is not set (or the endpoint is missing), the Studio uses **local demo mode** automatically. Users can also pick **Local demo** in the test area at any time.

## What gets sent

When **Live AI** is active, the browser sends:

- the assistant name, persona, task, greeting and private instructions;
- the extracted text of reference files (up to 5 files, about 12,000 characters total);
- the last few test messages and the new test message.

The server builds the system prompt, calls the provider and returns only the reply text. It never returns the key or the upstream response headers.

On a public share page (`/pages/assistant.html?share=...`), only the public profile is sent. Private instructions and files stay private, so they are not used by live replies on share pages.

## 1. Choose an AI provider

Any **OpenAI-compatible chat completions** API works. You need an API key from the provider.

| Provider | `AI_API_URL` | Example `AI_MODEL` |
| --- | --- | --- |
| OpenAI | `https://api.openai.com/v1/chat/completions` | `gpt-4o-mini` |
| OpenRouter | `https://openrouter.ai/api/v1/chat/completions` | `openai/gpt-4o-mini` |
| Groq | `https://api.groq.com/openai/v1/chat/completions` | `llama-3.3-70b-versatile` |
| Mistral | `https://api.mistral.ai/v1/chat/completions` | `mistral-small-latest` |
| Gemini (compat) | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` | `gemini-2.0-flash` |

Use the exact model IDs from your provider's model list. Provider pricing and limits apply.

## 2. Local development

1. Copy `.env.example` to `.env` in the project root.
2. Set `AI_API_KEY`, `AI_API_URL`, `AI_MODEL` and `AI_PROVIDER`.
3. Run `npm run dev` and open <http://localhost:3000/pages/studio.html>.
4. Open **Test** → **Live AI** and send a message.

The `.env` file is ignored by git. Never paste a key into `nexora-ai/` files or chat.

`npm run dev` starts `server.mjs`. It serves the static site and runs the same function as production at `/api/chat`.

## 3. Netlify deployment

1. In Netlify, open **Site configuration → Environment variables**.
2. Add `AI_API_KEY`, `AI_API_URL`, `AI_MODEL`, `AI_PROVIDER` (and any optional variable from `.env.example`).
3. Deploy. `netlify.toml` publishes `nexora-ai` and deploys `netlify/functions/chat.mjs`.
4. `/api/chat` is rewritten to the function. Open the Studio and check that **Live AI** is available.

To turn live AI off, remove `AI_API_KEY` from the environment and redeploy. The Studio falls back to local demo mode.

### Optional: map Studio models to provider models

The Studio directory lists models such as `chatgpt`, `claude`, `gemini` and `deepseek`. Set `AI_MODEL_MAP` to a JSON object to send a different provider model for each Studio model:

```
AI_MODEL_MAP={"chatgpt":"openai/gpt-4o-mini","claude":"anthropic/claude-3.5-haiku"}
```

This only works when your provider offers all mapped models (for example OpenRouter). Unmapped models use `AI_MODEL`.

## Endpoint contract

- `GET /api/chat` → `{ "configured": true, "provider": "openai", "model": "gpt-4o-mini" }`. Returns `configured: false` when no key is set. No key is returned.
- `POST /api/chat` with JSON:

```json
{
  "assistant": {
    "name": "Nova",
    "persona": "Professional",
    "task": "Writing",
    "instructions": "Answer in short paragraphs.",
    "greeting": "Hi!",
    "modelId": "chatgpt",
    "references": [{ "name": "brief.pdf", "text": "..." }]
  },
  "message": "Write a launch email.",
  "history": [{ "role": "user", "text": "..." }, { "role": "assistant", "text": "..." }]
}
```

- Success: `{ "reply": "...", "model": "...", "provider": "..." }`.
- Errors: `{ "error": "not_configured" | "rate_limited" | "bad_request" | "timeout" | "upstream_error" | "network_error" | "forbidden", "message": "..." }`.

## Safety limits

- Request body: 128 KB. Test message: 2,000 characters. History: last 10 messages.
- Reference text: up to 5 files, about 12,000 characters total.
- Rate limit: 15 test messages per minute per IP address (best effort per server instance).
- Cross-site browser requests are rejected (checked with `Sec-Fetch-Site` and the `Origin` header).
- The provider timeout is 45 seconds by default (`AI_TIMEOUT_MS`).
- Reply length: up to 8,000 characters; `AI_MAX_TOKENS` defaults to 600.

The endpoint is public because the Studio test area is public. Set a spending limit on the provider key. If you need sign-in before testing, add it at the provider or put the endpoint behind your own access rule.
