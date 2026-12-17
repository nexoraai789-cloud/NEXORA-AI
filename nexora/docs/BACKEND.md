# Backend-dependent features and architecture

NEXORA AI is a complete static front end with a LocalStorage prototype for content management. This document lists what only **looks** finished without a server, and how to add a real backend such as **Supabase** with server-side auth and email delivery.

No backend keys exist in this repository. Never place a service-role key or email API key in `nexora-ai/assets/js/`, in a browser script, or in a public repository.

---

## What is local-only today

| Feature | Current prototype behavior | What a real backend must provide |
| --- | --- | --- |
| Admin sign-in and permissions | `/admin/` is a public page with no login. Anyone who can open it in that browser can edit content. | Server-side authentication (email/password, magic link or SSO), an `admins` role, protected write endpoints and session expiry. |
| Shared content | Admin edits go to `localStorage` in the editor's browser only. Other visitors never see them. | A shared database; public read access to published rows; admin-only writes. |
| Contact and service requests | Validated and saved to the visitor's `localStorage`; success panel states “Your request was not sent.” | Database insert (rate-limited), notification email to the business, optional auto-reply, spam protection (captcha/honeypot), retention policy. |
| Newsletter | Email saved to `localStorage`; message states no email was sent. | Subscriber table, double opt-in confirmation, unsubscribe link, consent record, mailing provider. |
| Admin request inbox | Shows only requests created in the same browser. | Staff-only inbox reading from the shared database, status history, assignment, audit log. |
| Favorites / recently viewed / theme | Browser-only profile helpers; intentionally not synced. | Optional: keep local, or sync per authenticated user if accounts are added. |
| Recorded experiment previews | Static editorial samples; browser speech synthesis for the voice reading aid; sliders and storyboard are local UI. | Not a missing feature — these are labelled demonstrations by design. No AI generation API is called. |
| Media library / file uploads | Admin uses image paths typed or chosen from a fixed list. | Object storage (for example Supabase Storage) with admin-only uploads, file type/size validation and generated image URLs. |
| Search | Client-side scoring over the loaded seed/catalog (fast for 42 models and 9 articles). | Optional server-side search (Postgres full-text or an external search service) if the catalog grows large. |
| Analytics and monitoring | None connected. | Privacy-respecting analytics and error monitoring, if wanted. |

The forms already tell visitors the truth about local-only behavior. Keep those notices until the corresponding backend is live.

---

## Suggested architecture: Supabase + email provider

Supabase fits this project because it provides Postgres, row-level security, auth, storage and edge functions with a generous free tier. Any equivalent stack (Neon/Supabase + your own API, Appwrite, PocketBase, a small Node server) can work with the same data shapes.

### 1. Database tables

Mirror the seed shapes so the UI changes stay small. Keep text IDs (`id text primary key`) because public URLs already use slugs such as `?id=chatgpt` and `?slug=midjourney-vs-adobe-firefly`.

| Table | Key columns | Notes |
| --- | --- | --- |
| `categories` | `id`, `name`, `icon`, `blurb`, `sort_order` | Public read. |
| `providers` | `name` (primary key), `description` | Public read. |
| `models` | `id`, `name`, `provider`, `category` → categories.id, `pricing`, `tagline`, `description`, `website`, `pricing_url`, `platforms` jsonb, `features` jsonb, `strengths` jsonb, `limitations` jsonb, `free_plan`, `pricing_note`, `best_for`, `editor_note`, `added`, `popularity`, `featured`, `editor_score`, `published`, `updated_at` | Public read where `published = true`; admin write. |
| `experiments` | `id`, `title`, `category`, `mode`, `tools` jsonb, `excerpt`, `description`, `cover`, `gallery` jsonb, `prompt`, `steps` jsonb, `results` jsonb, `takeaway`, `duration`, `level`, `date`, `featured`, `disclosure`, `published`, `updated_at` | Public read where published. |
| `services` | `id`, `name`, `icon`, `short`, `description`, `deliverables` jsonb, `starting_price`, `timeline`, `featured`, `sort_order` | Public read; admin write. |
| `articles` | `id`, `slug` unique, `title`, `category`, `excerpt`, `cover`, `author`, `date`, `read_time`, `featured`, `body`, `published`, `updated_at` | Public read where published; admin write. |
| `requests` | `id` (reference), `name`, `email`, `service`, `subject`, `message`, `status`, `created_at`, `updated_at` | Anonymous INSERT only; SELECT/UPDATE/DELETE for admins only. Never expose publicly. |
| `newsletter_subscribers` | `id`, `email` unique, `status` (pending/confirmed/unsubscribed), `consent_at`, `confirmed_at`, `unsubscribed_at` | Insert via edge function; admins only read. |
| `settings` | single row or key/value table: site name, tagline, description, contact email, reply note, newsletter title/text, announcement, announcement link, default theme | Public read; admin write. |
| `admins` / `profiles` | `user_id uuid` referencing `auth.users`, `role` | Used in RLS policies; not readable by the public. |

The current seed fields map directly: camelCase keys in JavaScript can be mapped to snake_case columns in the adapter, or columns can keep camelCase quoted names if you prefer minimal mapping.

### 2. Row-level security (outline)

Enable RLS on every table in the `public` schema.

- `categories`, `providers`, `services`, `settings`, published `models`, published `experiments`, published `articles`: `SELECT` for `anon` and `authenticated`; `INSERT`/`UPDATE`/`DELETE` only when the caller is an admin.
- `requests`: `INSERT` for `anon` and `authenticated` (with server-side validation/rate limiting in an edge function), no anonymous `SELECT`; `SELECT`/`UPDATE`/`DELETE` only for admins.
- `newsletter_subscribers`: no direct anonymous `SELECT`; writes go through an edge function using the service role key so emails are not exposed.
- Admin check: a `SECURITY DEFINER` helper such as `public.is_admin()` that looks up `auth.uid()` in an `admins` table, referenced from policies.
- Add `published` flags so drafts created in admin can stay private; the current static prototype has no draft/published state.

Example policy pattern (adapt names before applying):

```sql
alter table public.models enable row level security;

create policy "Public can read published models"
  on public.models for select
  using (published = true);

create policy "Admins can manage models"
  on public.models for all
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());
```

Test policies with the anon key directly (for example from a script or SQL editor simulating roles) before launch. Do not rely on the UI hiding buttons as security.

### 3. Authentication

- Use Supabase Auth with email/password or magic links for a small team; enable email confirmation.
- Turn off public sign-ups or restrict them, then grant admin rows manually or through an invite flow.
- The static `/admin/` page becomes a login screen + authenticated dashboard. Keep admin routes out of search indexes and never ship a hard-coded password or token in JavaScript.
- Store the session in Supabase's recommended client storage; do not put the service-role key in the browser.

### 4. Email delivery for forms and newsletter

Recommended pattern: a Supabase Edge Function (server-side) or a Netlify Function.

1. Browser submits the form to the function with the public anon key or no key.
2. The function validates every field again, trims input, checks length, applies rate limiting and spam protection (honeypot/Turnstile), then inserts the request into `requests`.
3. The function calls an email provider's API with a server-side key (for example Resend, Postmark or SendGrid) to notify the business inbox and optionally send an auto-reply.
4. Newsletter signup uses the same pattern, inserts a pending subscriber, sends a double opt-in email, and confirms via a signed token link.

Environment variables (set in the Supabase dashboard / hosting provider, never in the repo):

- Public browser config: `SUPABASE_URL`, `SUPABASE_ANON_KEY` (safe to expose only because RLS is enabled).
- Server-only secrets: `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY` (or your provider's key), `NOTIFY_EMAIL_TO`, `NOTIFY_EMAIL_FROM`.
- If you later add Netlify Functions, set the same server-only secrets in Netlify's site environment variables.

Until this exists, keep the on-page messages that clearly say no email was sent.

### 5. Media storage

- Create a public-read bucket for site images; restrict uploads and deletes to authenticated admins.
- Validate MIME type and size at upload; generate resized variants if editors upload large photos.
- Store object URLs or paths in the same fields the seed uses (`cover`, `gallery[].src`). Keep the current `/assets/images/...` paths working for seed content.

### 6. Replacing the LocalStorage adapter

All UI code talks to `window.NexoraStore` in `nexora-ai/assets/js/store.js`; only the store touches `localStorage`.

Methods the UI uses:

- Async content methods: `init()`, `list(resource)`, `get(resource, id)`, `create(resource, input)`, `update(resource, id, patch)`, `remove(resource, id)`, `updateSettings(patch)`, `exportAll()`, `importAll(data)`, `reset()`.
- Sync helpers used during rendering: `snapshot()`, `settings()`, `categories()`, `categoryName(id)`, `categoryIcon(id)`, `providerInfo(name)`.
- Profile helpers (can remain local): favorites, recent, theme, newsletter.

Migration steps:

1. Add a `SupabaseAdapter` with the same method surface as `LocalAdapter`. Map table rows to the existing camelCase record shapes.
2. Cache the loaded catalog in memory so `snapshot()` and the other sync helpers keep working. Load data in `script.js` during boot (the store already exposes an async `init()`) and show a light loading/empty state if the request fails.
3. Keep `LocalAdapter` behind a flag (for example `?local=1`) as an offline demo fallback. The store already has a memory fallback when `localStorage` is unavailable.
4. Replace the admin CRUD calls; keep previews and form rendering. Remove the client-side `reset()` and `importAll()` from production admin or restrict them to a server-side maintenance tool.
5. Wire the contact, service and newsletter forms to the email functions and replace the “not sent” success messages with real confirmation states.
6. Add loading, retry and error states for failed network requests; the current UI assumes synchronous local success.
7. Verify RLS from an unauthenticated browser session and from a non-admin account before launch.

`NexoraStore.keys` and the LocalStorage keys (`nexora.content.v1`, `nexora.favorites.v1`, `nexora.recent.v1`, `nexora.theme.v1`, `nexora.newsletter.v1`) are documented in `store.js`; do not rename them without a migration step if you have existing local data you care about.

---

## Security checklist before going live

- [ ] RLS enabled on every Supabase table; policies tested with the anon key.
- [ ] Admin auth enforced server-side; no passwords or secrets in browser files.
- [ ] Service-role and email keys live only in server/function environment variables.
- [ ] Request and newsletter endpoints validate, rate-limit and protect against spam.
- [ ] No real customer data is collected while the prototype notices still say “not sent”.
- [ ] Privacy policy/consent text exists for the contact form and newsletter.
- [ ] Backups and an export routine exist for the database; retention rules exist for requests.
- [ ] `/admin/` is excluded from search engines and from sitemap/robots crawling.
- [ ] Placeholder domain and email are replaced; no `nexora.example` leftovers.
- [ ] Third-party tool details are re-verified against official pages; update `VERIFIED_ON`.
