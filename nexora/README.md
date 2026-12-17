# NEXORA AI — Discover. Experiment. Create.

NEXORA AI is a complete, production-ready **static website** for discovering AI tools, exploring recorded experiments, comparing models, requesting services and reading practical editorial guides.

It is built with **HTML5, CSS3 and vanilla JavaScript** under [`nexora-ai/`](nexora-ai/). There is no framework, no build step, no paid API, no database and no exposed key. The same files you develop with are the files you deploy.

| Home (mobile) | Model detail | Admin prototype |
| --- | --- | --- |
| ![NEXORA AI home page on mobile](docs/screenshots/home-mobile.png) | ![ChatGPT model detail page](docs/screenshots/model-detail.png) | ![Admin prototype overview](docs/screenshots/admin-overview.png) |

More screenshots (models directory, compare, article, experiment, admin requests and settings, contact success, dark theme, mobile menu) are in [`docs/screenshots/`](docs/screenshots/).

---

## What is included

- **42 AI models across 8 categories** (`assets/js/data.js`): pricing label (Free / Freemium / Paid), official website and pricing links, platforms, features, strengths, limitations, best-for notes, editorial score and an editorial review. Pricing labels and facts were checked against official provider pages on **December 16, 2026** (`verifiedOn`). No numeric third-party prices or invented ratings are stored; editorial opinion is labelled as opinion.
- **Models directory** with live search, category chips, pricing filter, sort (popularity, A–Z, Z–A, newest), load-more pagination, favorites, “saved only” filter and shareable URL parameters.
- **Model detail pages** with verified-vs-editorial labelling, official links, “at a glance” panel, related tools, compare shortcut, favorite toggle and recently-viewed tracking.
- **6 recorded experiments across 6 formats**: static gallery, image comparison slider, storyboard frames, script with browser voice preview, before/after code sample, and before/after image slider. Every experiment carries a “Recorded demonstration” label and a transparency note. Visuals are original editorial samples, not claimed tool output.
- **Compare tool** for 2–3 models side by side, with duplicate handling, removable third model and URL sharing (`?a=chatgpt&b=claude&c=midjourney`).
- **Services page** with 6 service offers and a validated request form; each service card links to the contact form with the service preselected.
- **Resources library** with 9 articles (News, Tutorials, Comparisons), featured article, search, category chips, load-more, article pages with table of contents, reading progress, copy-link action and related reading.
- **Contact page**, **Saved models page** (favorites + recently viewed), **About page** and a branded **404** state.
- **Admin prototype** (`/admin/`) for creating, editing, previewing and deleting models, categories, experiments, services and articles; managing customer requests and statuses; editing site settings (including the announcement bar); and exporting/importing/resetting content as JSON.
- **Design system** in `style.css`: Midnight Navy `#111827`, Warm Ivory `#F2F0E9`, Soft Lime `#B7D96B`; Montserrat headings, Inter body; light and dark themes; responsive layouts; reduced-motion rules; no neon, heavy glassmorphism or gradient clutter.
- **Original brand assets**: SVG logo, logo mark and favicon recreated from the supplied NEXORA AI mark, plus 12 generated editorial images in `assets/images/` (optimized progressive JPEGs, about 1.2 MB total).
- **SEO and deployment files**: per-page titles/descriptions, Open Graph and Twitter tags, canonical links (placeholder domain), WebSite JSON-LD on the home page, dynamic titles and descriptions on detail pages (plus SoftwareApplication JSON-LD on model detail pages), `robots.txt`, `sitemap.xml`, `_redirects` and `netlify.toml`.

All copy and structure are in English and use `lang="en"` with logical sections, ready for future Arabic support (a future locale would need `dir="rtl"`, translated copy and mirrored layout rules).

---

## Quick start

The site uses root-absolute paths (`/style.css`, `/assets/...`, `/pages/...`), so serve `nexora-ai/` as the web root. Opening `index.html` directly with `file://` will not load the assets correctly.

```bash
# From the repository root — Node not required, only Python 3
npm run dev
# or
python3 -m http.server 3000 --directory nexora-ai --bind 127.0.0.1
```

Then open:

- Public site: `http://localhost:3000/`
- Admin prototype: `http://localhost:3000/admin/`

No install step and no environment variables are needed. `package.json` only contains convenience scripts for the local static server.

---

## Project structure

```text
.
├── README.md
├── netlify.toml                  # Netlify publish dir, headers
├── package.json                  # Local static-server scripts only
├── docs/
│   ├── DEPLOYMENT.md             # Netlify, domain and go-live instructions
│   ├── EDITING-CONTENT.md        # Edit/add models and other content
│   ├── BACKEND.md                # What needs a real backend and how to add one
│   └── screenshots/              # Desktop/mobile captures from verification
└── nexora-ai/                    # <-- web root / Netlify publish directory
    ├── index.html                # Home page
    ├── style.css                 # Public design system and page styles
    ├── script.js                 # Shared shell + all public page controllers
    ├── robots.txt
    ├── sitemap.xml
    ├── _redirects                # Sends unknown paths to /pages/404.html with status 404
    ├── admin/
    │   ├── index.html
    │   ├── admin.css
    │   └── admin.js              # LocalStorage admin prototype
    ├── assets/
    │   ├── icons/                # logo.svg, logo-mark.svg, favicon.svg
    │   ├── images/               # 12 original editorial images (JPEG)
    │   └── js/
    │       ├── data.js           # VERIFIED_ON, settings, categories, providers, 42 models
    │       ├── content-data.js   # 6 services, 6 experiments, 9 articles, 1 sample request
    │       ├── store.js          # NexoraStore data layer (LocalAdapter + profile helpers)
    │       └── ui.js             # Icons, escaping, art motifs, date formatting, body parser
    └── pages/
        ├── models.html           ├── experiments.html   ├── services.html
        ├── model.html            ├── experiment.html    ├── compare.html
        ├── resources.html        ├── article.html       ├── about.html
        ├── contact.html          ├── saved.html         └── 404.html
```

`script.js` injects the shared header, footer and search modal into each static page shell, then runs the controller for that page. Each route has its own static HTML file with its own title, description and social metadata for crawlers and link previews.

---

## Routes

| URL | Page |
| --- | --- |
| `/` | Home |
| `/pages/models.html` | Models directory; supports `?q=`, `?category=`, `?pricing=`, `?sort=`, `?saved=1` |
| `/pages/model.html?id=<model-id>` | Model detail (for example `?id=chatgpt`) |
| `/pages/experiments.html` | Experiment list with category chips |
| `/pages/experiment.html?id=<experiment-id>` | Experiment detail (for example `?id=two-art-directions`) |
| `/pages/services.html` | Services; `?service=<service-id>` preselects the request form |
| `/pages/compare.html?a=<id>&b=<id>&c=<id>` | Compare two or three models |
| `/pages/resources.html` | Resources library; supports `?category=` |
| `/pages/article.html?slug=<slug>` | Article detail (for example `?slug=midjourney-vs-adobe-firefly`) |
| `/pages/about.html` | About, editorial standards, roadmap |
| `/pages/contact.html` | Contact and service request form; `?service=<id>#request` preselects a service |
| `/pages/saved.html` | Favorites and recently viewed models |
| `/pages/404.html` | Branded not-found state (unknown paths are rewritten here on Netlify) |
| `/admin/` | Local admin prototype (not indexed; see the security note below) |

---

## Accuracy and transparency rules used in the content

- **Verified facts** (pricing label, free-plan availability, platforms, feature list, limitations, official links) come from official provider pages and are dated with `verifiedOn: '2026-12-16'` in `assets/js/data.js`. The public model page shows “Catalog verified” and “Last updated” dates and tells visitors to confirm pricing with the provider.
- **Editorial opinion** (`strengths`, `editorNote`, `bestFor`, `editorScore`, `popularity`, “pick” labels) is separated visually and labelled as editorial.
- **Service starting prices** (From $290, From $1,200, …) are sample prices for NEXORA's own service offer, intended to be replaced with real business pricing. They are not third-party tool prices.
- **Recorded experiments** are labelled demonstrations. Sample images and frames were created for this prototype and are not outputs of the named tools. The voice preview uses the visitor's browser speech synthesis as a reading aid only.
- **Retired and renamed tools**: DALL·E 3 and Sora are excluded (retired at research time); Mistral Vibe is listed under its current name (formerly Le Chat), Luma Agents (formerly Dream Machine) and Devin Desktop (formerly Windsurf).
- **Admin edits and form submissions are local prototype behavior**, explained on-page and in the admin banner.

---

## Admin prototype — important limits

Open `/admin/` to manage content without a code editor.

- **What works:** Overview stats; create/edit/preview/delete models; categories (with a guard that blocks deleting a category still used by models); experiments (with draft and saved previews); services; articles (with draft and saved rendered previews); customer requests with search, status filter, status change, view and delete; website settings including announcement bar; JSON export, import (with confirmation) and “Reset demo content”.
- **Where data lives:** browser `localStorage` under `nexora.content.v1` for content. Favorites, recently viewed, theme and newsletter use separate keys. Public pages in the same browser read the edited content immediately.
- **Security:** this is **not** real authentication and **not** shared storage. Anyone who can open the admin URL in that browser can change data; changes do not appear on other devices or for other visitors; clearing site data or resetting removes them. **Do not collect private or live customer data with the prototype.**
- **Forms and newsletter:** they validate input, save locally and show a clear message that **no email was sent** because no mailing service is connected.
- **Read:** [`docs/BACKEND.md`](docs/BACKEND.md) for the features that require a backend and the suggested Supabase + email-provider architecture. The `NexoraStore` interface in `assets/js/store.js` keeps UI code separate from the LocalStorage adapter so it can be replaced later.

How to edit seed content permanently, add models and manage images: [`docs/EDITING-CONTENT.md`](docs/EDITING-CONTENT.md).

---

## Deploy

A complete walkthrough is in [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). Short version for Netlify:

1. Connect the repository (or drag the `nexora-ai/` folder into Netlify Drop).
2. **Build command:** leave empty. **Publish directory:** `nexora-ai`.
3. Deploy. `netlify.toml` supplies security headers, cache headers and `X-Robots-Tag: noindex` for `/admin/*`; `nexora-ai/_redirects` serves the branded 404 page with a 404 status for unknown paths.
4. Replace the placeholder domain `https://nexora-ai.example` and email `hello@nexora.example` before launch.

Before collecting real requests, connect a backend as described in `docs/BACKEND.md`, or keep the forms clearly labelled as a local prototype.

---

## Verification

Checked on **December 16, 2026** in headless Chromium (Playwright) against a local static server at desktop and mobile widths:

- All public routes load with **no console errors**: home, models, model detail, experiments, experiment detail, services, compare, resources, article, about, contact, saved and 404 (including unknown model/experiment IDs).
- Home shows 42 models, 8 categories, 6 experiments, 6 services and 3 article teasers; theme toggle persists; mobile nav opens/closes with Escape; no horizontal overflow at 1440 px or 390 px.
- Global search (`Ctrl/⌘+K`), empty state and newsletter validation work. Newsletter saves locally and states that no email was sent.
- Models directory: search, category filter, pricing filter, A–Z sort, saved-only empty state, clear-filters, load-more (9 → 18 cards), favorite persistence, URL sync and 404 state all behave as intended.
- Model detail (ChatGPT): verified/editorial labels, official links, pricing section, related tools, compare link, recent tracking and not-found state are present.
- Experiments: category filter; comparison slider updates its position; before/after slider, storyboard gallery, code sample and browser voice button (play/stop) work without errors.
- Compare: 2-model table, third model add/remove, URL sync, duplicate-selection message.
- Resources: featured article, load-more (6 → 9), search, empty state, category filter; article TOC, reading progress at 100%, related cards and hero image.
- Services and contact forms: required-field and format validation, service preselection via URL, local save, success panel stating the request was not sent; new requests appear in admin.
- Admin: add/edit/search/preview/delete model; category add, in-use delete guard and empty-category delete; experiment add/preview/delete; service edit reflected on the public page, add with “On request”, delete; article draft preview, save, preview and delete; request search, status change, view modal and delete; settings announcement reflected on the public home; export filename; reset; import confirmation, restore and final reset to clean sample data.
- All JavaScript files passed `node --check`.

**Not verified:** deployment on a live Netlify account, real email delivery, real authentication or multi-device persistence, Firefox/Safari rendering, screen-reader audits, and image quality on physical devices. The screenshots in `docs/screenshots/` come from the Chromium verification run.
