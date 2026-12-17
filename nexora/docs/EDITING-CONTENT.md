# Editing and adding content

There are two ways to change NEXORA AI content:

1. **Admin prototype (`/admin/`)** — fastest for demos; writes to this browser's `localStorage` only. Use **Export content as JSON** to keep a backup.
2. **Seed files in `nexora-ai/assets/js/`** — the permanent source of truth for the deployed site. Edit these, commit, and redeploy.

> **Important:** once a browser has a saved copy under `nexora.content.v1`, that copy overrides the seed files. After editing seed files, open **Admin → Website Settings → Reset demo content** in your browser (this deletes the local copy so the new seed appears), or clear that site's LocalStorage. Resetting restores the seed; it does not reset favorites, theme or recently viewed.

---

## Where content lives

| Content | File | Notes |
| --- | --- | --- |
| Verified date, site settings, categories, providers, 42 models | `nexora-ai/assets/js/data.js` | `VERIFIED_ON`, `NEXORA_SEED_CORE` |
| 6 services, 6 experiments, 9 articles, 1 sample request | `nexora-ai/assets/js/content-data.js` | `NEXORA_SEED_CONTENT` |
| Page titles, descriptions, canonical/OG tags | `nexora-ai/index.html`, `nexora-ai/pages/*.html` | Static HTML head of each route |
| Home-page editorial picks and layout copy | `nexora-ai/script.js` (`home` controller) | “Editor’s picks”, section headings |
| About-page stats, values, label table, roadmap | `nexora-ai/script.js` (`about` controller) | Confirm real facts before launch |
| Services, contact and newsletter copy that is not data-driven | `nexora-ai/script.js` | Form labels, validation messages |
| Admin reference lists (icon names, experiment modes, image paths) | `nexora-ai/admin/admin.js` | `CATEGORY_ICONS`, `SERVICE_ICONS`, `EXP_MODES`, `IMAGE_PATHS` |

---

## Adding an AI model

### With the admin (local demo)

1. Open `/admin/` → **Add New Model**.
2. Fill the form: name, provider, category, pricing label, official links and the descriptive fields used by the detail page. Fields marked with * are required.
3. Use **Preview draft** to check the rendered card before saving; then **Save**.
4. Edit or delete later from **Manage AI Models** using the row action icons.

### Permanently in `data.js`

Add an object to the `models` array inside `nexora-ai/assets/js/data.js`, following the existing entries:

```js
{
  id: 'tool-slug',                 // unique, lowercase, hyphenated; used as ?id=tool-slug
  name: 'Tool Name',
  provider: 'Provider Name',       // should match a key in the `providers` object
  category: 'text',                // id from `categories`: image, video, text, voice, code, design, productivity, business
  pricing: 'Freemium',             // 'Free' | 'Freemium' | 'Paid'
  tagline: 'One clear sentence for cards and headers.',
  description: 'What the tool is and who it is for.',
  website: 'https://official-site.example/',      // official homepage
  pricingUrl: 'https://official-site.example/pricing',
  platforms: ['Web', 'iOS', 'Android'],
  features: ['Feature one', 'Feature two'],
  strengths: ['Editorial strength one'],           // editorial opinion
  limitations: ['Editorial limitation one'],       // editorial opinion
  freePlan: 'Yes — what the free plan includes, or No — why.',
  pricingNote: 'Short pricing explanation. Do not invent numeric prices.',
  bestFor: 'One line describing the best use case.',
  editorNote: 'Our editorial take and trade-offs.',
  added: '2026-12-16',             // YYYY-MM-DD
  popularity: 70,                  // editorial sort order (higher = earlier), not traffic data
  featured: false,                 // true to allow it in featured slots
  editorScore: 8.0                 // editorial score shown only where the UI labels it as editorial
}
```

Optional fields on some existing entries (for example a short “pick” badge label) can be copied from neighbouring records.

After adding a model:

1. If the provider is new, add a short factual description under `providers` in `data.js` (keyed by the exact provider name).
2. Update `VERIFIED_ON` (for example `'2026-12-17'`) after checking the official site for pricing label, free-plan availability, platforms, features, limitations and links. If you did not re-check every model, still note in your release notes that the date applies to the full catalog.
3. Check the generated cover art: model covers are drawn in `nexora-ai/assets/js/ui.js` (`modelArt`) from the category and initials. Existing categories look consistent automatically; a brand-new category may need a motif added there.
4. Clear the local admin copy (Admin → Reset demo content) so the browser shows the new seed.
5. Reload `/pages/models.html?id=tool-slug` and confirm the detail page opens.

### Content rules to keep trust intact

- Pricing is stored as a **label** (`Free`, `Freemium`, `Paid`), not a numeric third-party price. Keep it that way unless you add a clear “checked on” date and source process.
- Keep verified facts (`features`, `limitations`, `freePlan`, `platforms`, `pricingNote`, links) separate from editorial opinion (`strengths`, `editorNote`, `bestFor`, `editorScore`, `popularity`).
- Do not add a tool that is retired, or use an old name without noting the rename.
- Never paste marketing claims or ratings you cannot support.

---

## Adding or editing a category

Admin: **Manage Categories**. Categories use `id` (slug), `name`, `icon` and `blurb`.

In `data.js`:

```js
{ id: 'research', name: 'Research AI', icon: 'book', blurb: 'One sentence about this group.' }
```

- `id` is stored on each model's `category` field. Renaming a category's display `name` is safe; changing its `id` requires updating every model that uses it.
- The admin blocks deleting a category while models still use it. Move those models first.
- Available icon names for categories live in `CATEGORY_ICONS` in `nexora-ai/admin/admin.js` and the icon set in `nexora-ai/assets/js/ui.js`.

---

## Services

Admin: **Manage Services**. Fields: `name`, `icon`, `startingPrice` (integer USD; `0` shows “On request”), `timeline`, `short`, `description`, `deliverables` (one per line in the admin), `featured`.

Permanent edit: the `services` array in `nexora-ai/assets/js/content-data.js`.

- Starting prices are **NEXORA's own sample service prices**, not third-party tool facts. Replace them with real business pricing before launch.
- Service cards link to `/pages/contact.html?service=<id>#request`; the contact form reads the `service` query parameter and preselects that service. Do not change service `id` values without updating links elsewhere; the contact form builds its options from this same list.

---

## Experiments

Admin: **Manage Experiments**. Fields: `title`, `category`, `mode`, `tools` (multi-select), `excerpt`, `description`, `cover`, `gallery`, `prompt`, `steps`, `results`, `takeaway`, `duration`, `level`, `date`, `featured`, `disclosure`.

`mode` must be one of:

| Mode | What the detail page renders |
| --- | --- |
| `image` | Static image gallery |
| `compare` | Comparison slider using the first two gallery images |
| `storyboard` | Storyboard frame grid (three frames in the seeded example) |
| `voice` | Script box and browser speech-synthesis preview (a reading aid only) |
| `code` | Before/after code sample |
| `beforeafter` | Before/after image slider using the first two gallery images |

Permanent edit: the `experiments` array in `nexora-ai/assets/js/content-data.js`.

Each experiment needs a clear `disclosure` that states it is a recorded demonstration and whether the visuals are original editorial samples. Do not describe generated sample images as outputs of the named tools.

Admin text formats:

- Gallery: one item per line, `path | alt text | caption`.
- Steps: one per line, `Step title | Step text`.
- Tools: selected from the model list by id.

If you add new image paths, add them to `IMAGE_PATHS` in `nexora-ai/admin/admin.js` so they appear in the admin datalist.

---

## Articles (Resources)

Admin: **Manage Articles**. Fields: `title`, `slug`, `category`, `date`, `readTime`, `author`, `cover`, `excerpt`, `body`, `featured`.

Permanent edit: the `articles` array in `nexora-ai/assets/js/content-data.js`.

The article body uses a small, safe text format parsed by `NX.parseBody` (no raw HTML is injected):

````text
## Section heading
### Sub-heading

A normal paragraph. Blank lines separate paragraphs. **Bold** is supported.

- First list item
- Second list item

> A pull quote.

```
code blocks use triple backticks
```
````

Public URL: `/pages/article.html?slug=<slug>`. Changing the slug changes the public URL. Article categories come from the seeded articles plus the admin datalist; keep the same category names (News, Tutorials, Comparisons) for consistent filtering and reading-time cards.

---

## Newsletter, site settings and the announcement bar

Admin: **Website Settings** edits `settings`:

`siteName`, `tagline`, `description`, `contactEmail`, `replyNote`, `newsletterTitle`, `newsletterText`, `announcement`, `announcementLink`, `defaultTheme`.

- Leaving the announcement empty hides the bar on public pages.
- The announcement link accepts a path such as `/pages/models.html`.
- `contactEmail` is a placeholder (`hello@nexora.example`) shown in the footer/contact area; replace it with a real monitored inbox.
- `defaultTheme` applies to new visitors who have not chosen a theme.
- `replyNote` is displayed near the request form; keep it truthful. The prototype sends no email.

Permanent edit: `NEXORA_SEED_CORE.settings` in `nexora-ai/assets/js/data.js`.

---

## Images and icons

- Folder: `nexora-ai/assets/images/`. Current files are progressive JPEGs, 1184×880 (portrait-ish editorial) or 1392×752 (video frames), about 50–140 KB each.
- To replace an image, keep the same filename or update every path that references it (`data.js` covers are CSS motifs, not image files; experiment galleries and article covers use image paths in `content-data.js`).
- Recommended: JPEG, sRGB, quality around 80–85, progressive, under ~300 KB, and a descriptive `alt` where the content is informative.
- The hero visual is `/assets/images/hero-visual.jpg`, used on the home page and as a fallback social image.
- Brand icons live in `nexora-ai/assets/icons/` (`logo.svg`, `logo-mark.svg`, `favicon.svg`). The inline logo used in the header/footer is defined in `NX.logo` in `ui.js`; keep the three places consistent if you change the mark.

---

## Export, import and reset

In **Admin → Website Settings → Prototype data**:

- **Export content as JSON** downloads `nexora-ai-content-YYYY-MM-DD.json` containing models, categories, experiments, services, articles, requests and settings.
- **Import content from JSON** validates that the file has at least `models` and `categories` arrays, asks for confirmation, then replaces local content. Export a backup first.
- **Reset demo content** removes `nexora.content.v1` from LocalStorage and restores the seed from `data.js` and `content-data.js`.
- Favorites, recently viewed, theme and newsletter emails are not part of export/import/reset.

Seed edits are permanent and deploy with the code; admin edits are local and are not written back to the repository.
