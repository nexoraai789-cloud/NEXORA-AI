# Deployment guide

The NEXORA AI site is a static folder: `nexora-ai/`. Netlify (or any static host) serves it as-is. There is no build command, no server runtime and no environment variable required for the static prototype.

## 1. Preview locally

Serve `nexora-ai/` as the web root, not the repository root. All internal links and assets start with `/`, so the site must be served over HTTP.

```bash
# From the repository root
npm run dev
# or
python3 -m http.server 3000 --directory nexora-ai --bind 127.0.0.1
```

Open `http://localhost:3000/` and `http://localhost:3000/admin/`.

- Opening `nexora-ai/index.html` directly from the file system (`file://`) will not load `/style.css`, `/script.js` or `/assets/...`.
- Any static server works (for example `npx serve nexora-ai`, VS Code Live Server pointed at `nexora-ai/`, or a local Nginx/Caddy root).

## 2. Deploy to Netlify

### Option A — connect a Git repository (recommended)

1. Push this repository to GitHub, GitLab or Bitbucket.
2. In Netlify choose **Add new site → Import an existing project** and pick the repository.
3. Set:
   - **Build command:** leave empty
   - **Publish directory:** `nexora-ai`
   - **Functions directory:** leave empty
4. Deploy. Netlify reads the root `netlify.toml`, which already sets `publish = "nexora-ai"`.

### Option B — Netlify Drop (no repository)

1. Open Netlify Drop in the Netlify dashboard.
2. Drag the **`nexora-ai` folder itself** into the drop area (not the repository root). Netlify publishes the folder contents as the site root.

### Option C — Netlify CLI

```bash
npm install -g netlify-cli
netlify deploy --dir=nexora-ai            # draft preview
netlify deploy --dir=nexora-ai --prod     # production
```

### What the configuration files do

- `netlify.toml` — sets publish directory, baseline security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`), a one-day cache header for `/assets/*` and `X-Robots-Tag: noindex, nofollow` for `/admin/*`.
- `nexora-ai/_redirects` — contains `/*  /pages/404.html  404`. Existing files take precedence, so only unknown paths are rewritten; the branded 404 page is returned with a real HTTP 404 status.
- `nexora-ai/robots.txt` — allows public pages, disallows `/admin/` and points to the sitemap.
- `nexora-ai/sitemap.xml` — lists the main public pages.

No SPA fallback is needed: every public route is its own HTML file and dynamic content is read from query parameters (`?id=`, `?slug=`).

## 3. Replace placeholders before launch

Search the project for these placeholder values and replace them:

| Placeholder | Where it appears | Replace with |
| --- | --- | --- |
| `https://nexora-ai.example` | `nexora-ai/index.html`, every file in `nexora-ai/pages/*.html` (canonical, `og:url`, `og:image`, `twitter:image`), `nexora-ai/sitemap.xml`, `nexora-ai/robots.txt` | Your real `https://` domain |
| `hello@nexora.example` | `nexora-ai/assets/js/data.js` → `NEXORA_SEED_CORE.settings.contactEmail` (the Admin settings form also shows it) | A monitored business inbox |
| `sample@nexora.example` | `nexora-ai/assets/js/content-data.js` → seeded sample request | Can stay as demo data, or edit/remove it |
| Service starting prices (`startingPrice`) | `nexora-ai/assets/js/content-data.js` → `services` | Your real starting prices, or `0` to display “On request” |
| About-page figures and roadmap wording | `nexora-ai/script.js` → `about` controller | Your approved company facts and plans |

Useful commands:

```bash
# List every placeholder domain occurrence
grep -rn "nexora-ai.example" nexora-ai

# List placeholder emails
grep -rn "nexora.example" nexora-ai
```

After replacing the domain, also update the JSON-LD `url` and `SearchAction.target` in `nexora-ai/index.html`, and the `Sitemap:` line in `nexora-ai/robots.txt`.

## 4. Custom domain and HTTPS

Add the custom domain in **Netlify → Domain management**. Netlify issues and renews the TLS certificate automatically. After the domain is live, confirm that `https://<your-domain>/sitemap.xml` and `/robots.txt` resolve, then submit the sitemap in Google Search Console if desired.

## 5. Forms, newsletter and admin on a static host

On Netlify without a backend:

- Contact and service forms validate and save the request to that visitor's browser `localStorage`; **no email is sent**. A success panel says so explicitly.
- The newsletter saves the email locally; **no email is sent**.
- Admin changes are stored in the admin's browser only. They do not appear for other visitors or on other devices.

This is intentional and labelled on the pages. Before collecting live requests:

1. Follow [`BACKEND.md`](BACKEND.md) to connect a database, server-side admin auth and email delivery, **or**
2. Keep the local prototype clearly labelled and add access protection around `/admin/` (for example Netlify password protection or site-level access control). Netlify protection is an extra layer, not a replacement for real application authentication.

Netlify Forms is not configured in this project, and the forms do not include `data-netlify` attributes.

## 6. Update workflow

- **Permanent content changes** (new models, edited copy, new services/articles): edit the seed files in `nexora-ai/assets/js/` as described in [`EDITING-CONTENT.md`](EDITING-CONTENT.md), commit, and let Netlify redeploy. Increment `VERIFIED_ON` after re-checking provider pages.
- **Temporary local edits** via `/admin/` live only in that browser. Use **Export content as JSON** before clearing browser data, and **Import** to move content between browsers during a demo. Content edited in the admin is not written back to the repository.
- **Static HTML changes** (titles, descriptions, canonical URLs) are in each `nexora-ai/pages/*.html` file and `nexora-ai/index.html`.
- After replacing images in `nexora-ai/assets/images/`, hard-refresh the browser (the folder uses a one-day cache header).

## 7. Post-deploy checklist

- [ ] `/` loads with images and no browser-console errors.
- [ ] `/pages/models.html`, a model detail URL, `/pages/experiments.html`, a compare URL, `/pages/resources.html`, an article URL, `/pages/about.html`, `/pages/contact.html` and `/pages/saved.html` all load.
- [ ] An unknown URL such as `/no-such-page` shows the branded 404 page and returns HTTP 404.
- [ ] `/admin/` loads; it is excluded from search engines by `robots.txt` and the `X-Robots-Tag` header.
- [ ] Placeholder domain and email are replaced; canonical and `og:url` values use the live domain.
- [ ] Contact and service forms show the “not sent / saved in this browser” message until a backend is connected.
- [ ] Theme toggle works in both directions; mobile navigation works on a real phone.
- [ ] If the site is public, confirm how `/admin/` should be exposed before any real customer data is collected.
