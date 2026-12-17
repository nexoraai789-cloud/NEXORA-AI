/*
  NEXORA AI — admin/admin.js
  Local prototype dashboard. All writes go through NexoraStore (LocalStorage).
  This is NOT secure authentication and NOT shared cloud storage.
*/
(function () {
  'use strict';

  const Store = window.NexoraStore;
  const NX = window.NX;
  const e = NX.esc;
  const ic = NX.icon;
  const root = document.getElementById('adminRoot');
  const dialogHost = document.getElementById('adminDialogHost');
  const previewHost = document.getElementById('adminPreviewHost');
  const sidebar = document.getElementById('adminSidebar');
  const sidebarBackdrop = document.querySelector('[data-admin-menu-close]');
  const menuBtn = document.querySelector('[data-admin-menu]');

  const TITLES = {
    overview: 'Overview', models: 'Manage AI Models', categories: 'Manage Categories',
    experiments: 'Manage Experiments', services: 'Manage Services', articles: 'Manage Articles',
    requests: 'Customer Requests', settings: 'Website Settings'
  };
  const CATEGORY_ICONS = ['image', 'video', 'chat', 'wave', 'code', 'cube', 'bolt', 'briefcase', 'pen', 'grid', 'sparkles', 'layers', 'shield', 'book'];
  const SERVICE_ICONS = ['image', 'video', 'cube', 'code', 'pen', 'bolt', 'sparkles', 'layout', 'users', 'briefcase', 'book'];
  const EXP_MODES = [
    ['image', 'Static image gallery'], ['compare', 'Comparison slider — two frames'],
    ['storyboard', 'Storyboard frames'], ['voice', 'Script and browser voice preview'],
    ['code', 'Before / after code sample'], ['beforeafter', 'Before / after image slider']
  ];
  const REQUEST_STATUSES = ['New', 'In review', 'Replied', 'Archived'];
  const IMAGE_PATHS = [
    '/assets/images/hero-visual.jpg', '/assets/images/cover-landscape.jpg', '/assets/images/cover-voice.jpg', '/assets/images/cover-workspace.jpg',
    '/assets/images/exp-campaign.jpg', '/assets/images/exp-compare-a.jpg', '/assets/images/exp-compare-b.jpg', '/assets/images/exp-video-1.jpg',
    '/assets/images/exp-video-2.jpg', '/assets/images/exp-video-3.jpg', '/assets/images/exp-before.jpg', '/assets/images/exp-after.jpg'
  ];

  const state = {
    section: 'overview',
    models: { q: '', category: 'all' },
    experiments: { q: '' },
    services: { q: '' },
    articles: { q: '' },
    requests: { q: '', status: 'all' }
  };

  const today = () => new Date().toISOString().slice(0, 10);
  const clean = (v) => String(v == null ? '' : v).trim();
  const lines = (name) => String(name || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const commas = (name) => String(name || '').split(',').map((s) => s.trim()).filter(Boolean);
  const nl = (list) => (list || []).join('\n');
  const lower = (v) => String(v || '').toLowerCase();
  const sortedByDateDesc = (key) => (a, b) => String(b[key] || '').localeCompare(String(a[key] || ''));

  /* ====================================================================== */
  /* Theme, sidebar and modal utilities                                     */
  /* ====================================================================== */
  function setThemeIcon() {
    const dark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.innerHTML = ic(dark ? 'sun' : 'moon');
      btn.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
      btn.title = dark ? 'Light theme' : 'Dark theme';
    });
  }

  function setSidebar(open) {
    if (!sidebar) return;
    sidebar.classList.toggle('is-open', open);
    if (sidebarBackdrop) sidebarBackdrop.hidden = !open;
    if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    document.body.classList.toggle('no-scroll', open);
  }

  let dialogLastFocus = null;
  let previewLastFocus = null;
  let confirmResolve = null;

  function openDialog(opts) {
    const options = opts || {};
    if (!dialogHost.innerHTML) dialogLastFocus = document.activeElement;
    dialogHost.innerHTML = '<div class="admin-modal">' +
      '<div class="admin-modal-backdrop" data-dialog-backdrop></div>' +
      '<div class="admin-modal-card ' + (options.size || '') + '" role="dialog" aria-modal="true" aria-labelledby="adminDialogTitle">' +
        '<div class="admin-modal-head"><div>' +
          (options.kicker ? '<span class="admin-kicker">' + e(options.kicker) + '</span>' : '') +
          '<h2 id="adminDialogTitle">' + e(options.title || '') + '</h2>' +
          (options.subtitle ? '<p>' + e(options.subtitle) + '</p>' : '') +
        '</div><button type="button" class="icon-btn" data-modal-close aria-label="Close dialog">' + ic('x') + '</button></div>' +
        '<div class="admin-modal-body">' + (options.body || '') + '</div>' +
        '<div class="admin-modal-foot">' + (options.footer || '<button type="button" class="btn btn-secondary" data-modal-close>Close</button>') + '</div>' +
      '</div>' +
    '</div>';
    const card = dialogHost.querySelector('.admin-modal-card');
    const first = card.querySelector('.admin-modal-body input:not([type="hidden"]):not([type="checkbox"]), .admin-modal-body select, .admin-modal-body textarea') || card.querySelector('[data-modal-close]:not(.admin-modal-head .icon-btn)') || card.querySelector('[data-confirm]');
    if (first) first.focus();
    return card;
  }

  function closeDialog(result) {
    const resolve = confirmResolve;
    confirmResolve = null;
    dialogHost.innerHTML = '';
    if (dialogLastFocus && document.contains(dialogLastFocus)) dialogLastFocus.focus({ preventScroll: true });
    if (resolve) resolve(result === true);
  }

  function openPreview(title, html, subtitle) {
    if (!previewHost.innerHTML) previewLastFocus = document.activeElement;
    previewHost.innerHTML = '<div class="admin-modal">' +
      '<div class="admin-modal-backdrop" data-preview-close></div>' +
      '<div class="admin-modal-card wide" role="dialog" aria-modal="true" aria-labelledby="adminPreviewTitle">' +
        '<div class="admin-modal-head"><div><span class="admin-kicker">Preview before publishing</span><h2 id="adminPreviewTitle">' + e(title) + '</h2>' + (subtitle ? '<p>' + e(subtitle) + '</p>' : '') + '</div>' +
        '<button type="button" class="icon-btn" data-preview-close aria-label="Close preview">' + ic('x') + '</button></div>' +
        '<div class="admin-modal-body"><div class="admin-preview">' + html + '</div></div>' +
        '<div class="admin-modal-foot"><span class="left small muted">This is a draft or saved-record preview, not the public page design.</span><button type="button" class="btn btn-primary" data-preview-close>Close preview</button></div>' +
      '</div>' +
    '</div>';
    const closeBtn = previewHost.querySelector('[data-preview-close].icon-btn');
    if (closeBtn) closeBtn.focus();
  }

  function closePreview() {
    if (!previewHost.innerHTML) return;
    previewHost.innerHTML = '';
    if (previewLastFocus && document.contains(previewLastFocus)) previewLastFocus.focus({ preventScroll: true });
  }

  function askConfirm(opts) {
    return new Promise((resolve) => {
      confirmResolve = resolve;
      openDialog({
        title: opts.title, size: 'narrow', kicker: 'Please confirm',
        body: '<div class="confirm-box"><span class="icon-tile ' + (opts.danger ? '' : 'lime') + '">' + ic(opts.danger ? 'alert' : 'info') + '</span><p>' + e(opts.message) + '</p></div>',
        footer: '<button type="button" class="btn btn-secondary" data-confirm="no">Cancel</button><button type="button" class="btn ' + (opts.danger ? 'btn-danger' : 'btn-primary') + '" data-confirm="yes">' + e(opts.confirmLabel || 'Confirm') + '</button>'
      });
      const yes = dialogHost.querySelector('[data-confirm="yes"]'); if (yes) yes.focus();
    });
  }

  dialogHost.addEventListener('click', (event) => {
    const confirmBtn = event.target.closest('[data-confirm]');
    if (confirmBtn) { closeDialog(confirmBtn.getAttribute('data-confirm') === 'yes'); return; }
    if (event.target.closest('[data-modal-close]') || event.target.hasAttribute('data-dialog-backdrop')) closeDialog(false);
  });
  previewHost.addEventListener('click', (event) => { if (event.target.closest('[data-preview-close]') || event.target.hasAttribute('data-preview-close')) closePreview(); });

  document.addEventListener('keydown', (event) => {
    const previewOpen = !!previewHost.querySelector('.admin-modal');
    const dialogOpen = !!dialogHost.querySelector('.admin-modal');
    if (event.key === 'Escape') {
      if (previewOpen) { event.preventDefault(); closePreview(); return; }
      if (dialogOpen) { event.preventDefault(); closeDialog(false); return; }
    }
    if (event.key === 'Tab' && (previewOpen || dialogOpen)) {
      const host = previewOpen ? previewHost : dialogHost;
      const card = host.querySelector('.admin-modal-card');
      const focusables = Array.from(card.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')).filter((el) => el.offsetParent !== null);
      if (!focusables.length) return;
      const first = focusables[0]; const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
    }
  });

  /* ====================================================================== */
  /* Previews                                                               */
  /* ====================================================================== */
  function listBox(title, items, ordered) {
    const list = (items || []).filter(Boolean);
    if (!list.length) return '<div class="preview-box"><h4>' + e(title) + '</h4><p class="muted">Not set yet.</p></div>';
    return '<div class="preview-box"><h4>' + e(title) + '</h4><ul>' + list.map((x) => '<li>' + e(x) + '</li>').join('') + '</ul></div>';
  }

  function previewModel(m, draft) {
    const name = m.name || 'Untitled model';
    const cat = m.category || 'text';
    const artModel = { name: name, category: cat };
    const pricing = m.pricing || 'Freemium';
    return '<div class="preview-art">' + NX.modelArt(artModel) + '</div>' +
      '<div class="admin-preview-meta">' + NX.priceBadge(pricing) + '<span class="badge badge-outline">' + e(NX.categoryLabel(cat)) + '</span>' + (draft ? '<span class="badge badge-warn">Unsaved draft</span>' : '<span class="badge badge-outline">Saved record</span>') + '</div>' +
      '<div><h2>' + e(name) + '</h2><p class="muted" style="margin-top:6px">' + e(m.provider || 'Provider not set') + ' · ' + e(m.tagline || 'No tagline yet.') + '</p></div>' +
      '<div class="preview-box"><h4>Overview</h4><p>' + e(m.description || 'No description yet.') + '</p><p style="margin-top:8px"><strong>Best for:</strong> ' + e(m.bestFor || 'Not set') + '</p></div>' +
      '<div class="preview-grid">' + listBox('Main features', m.features) + listBox('Platforms', m.platforms) + listBox('Strengths (editorial)', m.strengths) + listBox('Limitations', m.limitations) + '</div>' +
      '<div class="preview-grid"><div class="preview-box"><h4>Pricing label and free plan</h4><p>' + e(m.pricingNote || 'No pricing note.') + '</p><p style="margin-top:8px">' + e(m.freePlan || 'No free-plan note.') + '</p></div>' +
      '<div class="preview-box"><h4>Editorial review</h4><p>' + e(m.editorNote || 'No editor note yet.') + '</p></div></div>' +
      '<div class="preview-box"><h4>Official links</h4><p>' + e(m.website || 'No website URL yet.') + '<br>' + e(m.pricingUrl || 'No pricing URL yet.') + '</p></div>';
  }

  function previewArticle(a, draft) {
    const parsed = NX.parseBody(a.body || '');
    return '<div class="admin-preview-meta"><span class="badge badge-lime">' + e(a.category || 'Uncategorised') + '</span>' + (a.featured ? '<span class="badge badge-outline">Featured</span>' : '') + (draft ? '<span class="badge badge-warn">Unsaved draft</span>' : '<span class="badge badge-outline">Saved record</span>') + '<span>' + e(a.date || '') + ' · ' + e(a.readTime || '') + ' read</span></div>' +
      '<div><h2>' + e(a.title || 'Untitled article') + '</h2><p class="muted" style="margin-top:8px">' + e(a.excerpt || 'No excerpt yet.') + '</p><p class="small muted" style="margin-top:8px">By ' + e(a.author || 'NEXORA Editorial') + ' · slug: ' + e(a.slug || NX.slugify(a.title || 'article')) + '</p></div>' +
      (a.cover ? '<img src="' + e(a.cover) + '" alt="Article cover preview" style="width:100%;max-height:280px;object-fit:cover;border-radius:14px">' : '') +
      (parsed.html ? '<div class="prose">' + parsed.html + '</div>' : '<div class="preview-box"><p class="muted">Add a body to preview the article.</p></div>');
  }

  function previewExperiment(x, draft) {
    const tools = (x.tools || []).map((id) => { const m = Store.snapshot().models.find((z) => z.id === id); return m ? m.name : id; });
    return '<div class="admin-preview-meta"><span class="badge badge-dark">Recorded demo</span><span class="badge badge-outline">' + e(x.category || 'Uncategorised') + '</span><span class="badge badge-outline">' + e(x.level || 'Beginner') + '</span>' + (draft ? '<span class="badge badge-warn">Unsaved draft</span>' : '') + '</div>' +
      '<div><h2>' + e(x.title || 'Untitled experiment') + '</h2><p class="muted" style="margin-top:8px">' + e(x.excerpt || '') + '</p></div>' +
      (x.cover ? '<img src="' + e(x.cover) + '" alt="Experiment cover preview" style="width:100%;max-height:260px;object-fit:cover;border-radius:14px">' : '') +
      '<div class="preview-grid">' + listBox('Tools used', tools) + listBox('What we got', x.results) + '</div>' +
      '<div class="preview-box"><h4>Brief</h4><p>' + e(x.description || '') + '</p></div>' +
      '<div class="preview-box"><h4>Step by step</h4>' + ((x.steps || []).length ? '<ol style="display:flex;flex-direction:column;gap:6px">' + x.steps.map((s, i) => '<li><strong>' + (i + 1) + '. ' + e(s.title) + '</strong> — ' + e(s.text) + '</li>').join('') + '</ol>' : '<p class="muted">No steps yet.</p>') + '</div>' +
      '<div class="preview-box"><h4>Transparency note</h4><p>' + e(x.disclosure || 'Add a disclosure to explain what is recorded.') + '</p></div>';
  }

  function previewService(s, draft) {
    return '<div class="admin-preview-meta"><span class="icon-tile lime" style="width:38px;height:38px;border-radius:11px">' + ic(s.icon || 'sparkles') + '</span><span class="badge badge-outline">' + (Number(s.startingPrice) > 0 ? 'From $' + Number(s.startingPrice).toLocaleString('en-US') : 'On request') + '</span><span class="badge badge-outline">' + e(s.timeline || 'Timeline not set') + '</span>' + (draft ? '<span class="badge badge-warn">Unsaved draft</span>' : '') + '</div>' +
      '<div><h2>' + e(s.name || 'Untitled service') + '</h2><p class="muted" style="margin-top:8px">' + e(s.short || '') + '</p></div>' +
      '<div class="preview-box"><h4>Description</h4><p>' + e(s.description || 'No description yet.') + '</p></div>' +
      listBox('Deliverables', s.deliverables);
  }

  /* ====================================================================== */
  /* Form builders                                                          */
  /* ====================================================================== */
  function optionsHtml(options, selected) {
    return options.map((o) => '<option value="' + e(o[0]) + '"' + (String(o[0]) === String(selected) ? ' selected' : '') + '>' + e(o[1]) + '</option>').join('');
  }
  function datalist(id, values) { return '<datalist id="' + id + '">' + values.map((v) => '<option value="' + e(v) + '"></option>').join('') + '</datalist>'; }

  function modelFormHtml(m) {
    const r = m || {};
    const cats = Store.snapshot().categories.map((c) => [c.id, c.name]);
    return '<form id="adminEntityForm" class="admin-form" novalidate><div class="form-grid">' +
      '<div class="field"><label for="mfName">Model name<span class="req">*</span></label><input class="input" id="mfName" name="name" required value="' + e(r.name || '') + '" placeholder="e.g. ChatGPT"></div>' +
      '<div class="field"><label for="mfProvider">Provider<span class="req">*</span></label><input class="input" id="mfProvider" name="provider" required value="' + e(r.provider || '') + '" placeholder="e.g. OpenAI"></div>' +
      '<div class="field"><label for="mfCategory">Category<span class="req">*</span></label><select class="select" id="mfCategory" name="category" required>' + optionsHtml(cats, r.category || cats[0][0]) + '</select></div>' +
      '<div class="field"><label for="mfPricing">Pricing label<span class="req">*</span></label><select class="select" id="mfPricing" name="pricing" required>' + optionsHtml([['Freemium', 'Freemium — free tier plus paid'], ['Free', 'Free'], ['Paid', 'Paid — no free tier']], r.pricing || 'Freemium') + '</select></div>' +
      '<div class="field span-2"><label for="mfTagline">Short tagline</label><input class="input" id="mfTagline" name="tagline" value="' + e(r.tagline || '') + '" placeholder="One sentence on what the tool does."></div>' +
      '<div class="field span-2"><label for="mfDescription">Description</label><textarea class="textarea" id="mfDescription" name="description" style="min-height:90px">' + e(r.description || '') + '</textarea></div>' +
      '<div class="field"><label for="mfWebsite">Official website<span class="req">*</span></label><input class="input" id="mfWebsite" name="website" type="url" required value="' + e(r.website || '') + '" placeholder="https://example.com"></div>' +
      '<div class="field"><label for="mfPricingUrl">Official pricing URL</label><input class="input" id="mfPricingUrl" name="pricingUrl" type="url" value="' + e(r.pricingUrl || '') + '" placeholder="https://example.com/pricing"></div>' +
      '<div class="field"><label for="mfPlatforms">Platforms</label><input class="input" id="mfPlatforms" name="platforms" value="' + e((r.platforms || []).join(', ')) + '" placeholder="Web, iOS, Android, API"><span class="hint">Separate with commas.</span></div>' +
      '<div class="field"><label for="mfAdded">Added date</label><input class="input" id="mfAdded" name="added" type="date" value="' + e(r.added || today()) + '"></div>' +
      '<div class="field"><label for="mfFeatures">Main features</label><textarea class="textarea" id="mfFeatures" name="features" placeholder="One feature per line">' + e(nl(r.features)) + '</textarea><span class="hint">One per line. Verify against official pages.</span></div>' +
      '<div class="field"><label for="mfFreePlan">Free plan details</label><textarea class="textarea" id="mfFreePlan" name="freePlan" placeholder="Describe the free tier or say No — paid only.">' + e(r.freePlan || '') + '</textarea></div>' +
      '<div class="field"><label for="mfStrengths">Strengths (editorial)</label><textarea class="textarea" id="mfStrengths" name="strengths" placeholder="One per line">' + e(nl(r.strengths)) + '</textarea><span class="hint">Editorial opinion, shown with a label.</span></div>' +
      '<div class="field"><label for="mfLimitations">Limitations</label><textarea class="textarea" id="mfLimitations" name="limitations" placeholder="One per line">' + e(nl(r.limitations)) + '</textarea></div>' +
      '<div class="field"><label for="mfPricingNote">Pricing note</label><textarea class="textarea" id="mfPricingNote" name="pricingNote" placeholder="Summarise the plan structure. Do not invent prices.">' + e(r.pricingNote || '') + '</textarea></div>' +
      '<div class="field"><label for="mfBestFor">Best for</label><textarea class="textarea" id="mfBestFor" name="bestFor" placeholder="The job this tool fits best.">' + e(r.bestFor || '') + '</textarea></div>' +
      '<div class="field span-2"><label for="mfEditorNote">Editor’s note (review opinion)</label><textarea class="textarea" id="mfEditorNote" name="editorNote">' + e(r.editorNote || '') + '</textarea></div>' +
      '<div class="field"><label for="mfPick">Recommendation label</label><input class="input" id="mfPick" name="pick" value="' + e(r.pick || '') + '" placeholder="e.g. Best for voice production"><span class="hint">Shows in “Recommended tools” on the home page.</span></div>' +
      '<div class="field"><label for="mfOldName">Former name (optional)</label><input class="input" id="mfOldName" name="oldName" value="' + e(r.oldName || '') + '" placeholder="e.g. formerly Le Chat"></div>' +
      '<label class="check-field span-2"><input type="checkbox" name="featured"' + (r.featured ? ' checked' : '') + '><span>Feature on the homepage<small>Featured models appear in the “Featured AI models” grid.</small></span></label>' +
    '</div></form>';
  }

  function collectModel(form) {
    const f = new FormData(form);
    return {
      name: clean(f.get('name')), provider: clean(f.get('provider')), category: clean(f.get('category')), pricing: clean(f.get('pricing')),
      tagline: clean(f.get('tagline')), description: clean(f.get('description')), website: clean(f.get('website')), pricingUrl: clean(f.get('pricingUrl')),
      platforms: commas(f.get('platforms')), features: lines(f.get('features')), freePlan: clean(f.get('freePlan')),
      strengths: lines(f.get('strengths')), limitations: lines(f.get('limitations')), pricingNote: clean(f.get('pricingNote')),
      bestFor: clean(f.get('bestFor')), editorNote: clean(f.get('editorNote')), pick: clean(f.get('pick')), oldName: clean(f.get('oldName')),
      added: clean(f.get('added')) || today(), featured: form.querySelector('[name="featured"]').checked
    };
  }

  function categoryFormHtml(c) {
    const r = c || {};
    return '<form id="adminEntityForm" class="admin-form" novalidate><div class="form-grid">' +
      '<div class="field span-2"><label for="cfName">Category name<span class="req">*</span></label><input class="input" id="cfName" name="name" required value="' + e(r.name || '') + '" placeholder="e.g. Research AI"></div>' +
      '<div class="field"><label for="cfIcon">Icon</label><select class="select" id="cfIcon" name="icon">' + CATEGORY_ICONS.map((n) => '<option value="' + n + '"' + ((r.icon || 'grid') === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="cfId">URL id</label><input class="input" id="cfId" value="' + e(r.id || 'Generated from the name') + '" disabled></div>' +
      '<div class="field span-2"><label for="cfBlurb">Short description</label><textarea class="textarea" id="cfBlurb" name="blurb" style="min-height:90px">' + e(r.blurb || '') + '</textarea><span class="hint">Shown on category tiles and the directory.</span></div>' +
    '</div></form>';
  }

  function experimentFormHtml(x) {
    const r = x || {};
    const d = Store.snapshot();
    const cats = Array.from(new Set(d.experiments.map((z) => z.category).concat(['Image generation', 'Text-to-image comparison', 'AI video', 'Voice generation', 'AI coding', 'Before and after'])));
    const toolOpts = d.models.slice().sort((a, b) => a.name.localeCompare(b.name)).map((m) => '<option value="' + e(m.id) + '"' + ((r.tools || []).includes(m.id) ? ' selected' : '') + '>' + e(m.name) + ' — ' + e(NX.categoryLabel(m.category)) + '</option>').join('');
    const galleryText = (r.gallery || []).map((g) => [g.src, g.alt || '', g.caption || ''].join(' | ')).join('\n');
    const stepsText = (r.steps || []).map((s) => (s.title || '') + ' | ' + (s.text || '')).join('\n');
    return '<form id="adminEntityForm" class="admin-form" novalidate><div class="form-grid">' +
      '<div class="field span-2"><label for="efTitle">Title<span class="req">*</span></label><input class="input" id="efTitle" name="title" required value="' + e(r.title || '') + '"></div>' +
      '<div class="field"><label for="efCategory">Category<span class="req">*</span></label><input class="input" id="efCategory" name="category" required list="expCategoryList" value="' + e(r.category || 'Image generation') + '">' + datalist('expCategoryList', cats) + '</div>' +
      '<div class="field"><label for="efMode">Demonstration format<span class="req">*</span></label><select class="select" id="efMode" name="mode" required>' + optionsHtml(EXP_MODES, r.mode || 'image') + '</select></div>' +
      '<div class="field"><label for="efLevel">Level</label><select class="select" id="efLevel" name="level">' + optionsHtml([['Beginner', 'Beginner'], ['Intermediate', 'Intermediate'], ['Advanced', 'Advanced']], r.level || 'Beginner') + '</select></div>' +
      '<div class="field"><label for="efDate">Published date</label><input class="input" id="efDate" name="date" type="date" value="' + e(r.date || today()) + '"></div>' +
      '<div class="field"><label for="efDuration">Duration</label><input class="input" id="efDuration" name="duration" value="' + e(r.duration || 'About 1 hour') + '"></div>' +
      '<div class="field"><label for="efCover">Cover image path<span class="req">*</span></label><input class="input" id="efCover" name="cover" required list="imagePaths" value="' + e(r.cover || '/assets/images/exp-campaign.jpg') + '">' + datalist('imagePaths', IMAGE_PATHS) + '</div>' +
      '<div class="field span-2"><label for="efTools">Tools used</label><select class="select" id="efTools" name="tools" multiple size="6">' + toolOpts + '</select><span class="hint">Hold Ctrl / ⌘ to select more than one tool. Links appear on the experiment page.</span></div>' +
      '<div class="field span-2"><label for="efExcerpt">Short excerpt<span class="req">*</span></label><textarea class="textarea" id="efExcerpt" name="excerpt" required style="min-height:74px">' + e(r.excerpt || '') + '</textarea></div>' +
      '<div class="field span-2"><label for="efDescription">Description</label><textarea class="textarea" id="efDescription" name="description">' + e(r.description || '') + '</textarea></div>' +
      '<div class="field span-2"><label for="efPrompt">Prompt / brief / direction notes</label><textarea class="textarea" id="efPrompt" name="prompt">' + e(r.prompt || '') + '</textarea></div>' +
      '<div class="field span-2"><label for="efGallery">Gallery frames</label><textarea class="textarea" id="efGallery" name="gallery" placeholder="/assets/images/exp-campaign.jpg | Alt text | Caption">' + e(galleryText) + '</textarea><span class="hint">One frame per line: <code>src | alt text | caption</code>. Comparison and before/after formats need two frames. Leave empty to use the cover as one frame.</span></div>' +
      '<div class="field span-2"><label for="efSteps">Steps</label><textarea class="textarea" id="efSteps" name="steps" placeholder="Step title | Step explanation">' + e(stepsText) + '</textarea><span class="hint">One step per line: <code>Title | explanation</code>.</span></div>' +
      '<div class="field"><label for="efResults">Results</label><textarea class="textarea" id="efResults" name="results" placeholder="One result per line">' + e(nl(r.results)) + '</textarea></div>' +
      '<div class="field"><label for="efTakeaway">Takeaway</label><textarea class="textarea" id="efTakeaway" name="takeaway">' + e(r.takeaway || '') + '</textarea></div>' +
      '<div class="field"><label for="efScript">Voice script (voice format only)</label><textarea class="textarea" id="efScript" name="script">' + e(r.script || '') + '</textarea></div>' +
      '<div class="field"><label for="efLanguage">Code language label (code format only)</label><input class="input" id="efLanguage" name="language" value="' + e(r.language || 'javascript') + '"></div>' +
      '<div class="field"><label for="efCodeBefore">Code before (code format only)</label><textarea class="textarea code-area" id="efCodeBefore" name="codeBefore">' + e(r.codeBefore || '') + '</textarea></div>' +
      '<div class="field"><label for="efCodeAfter">Code after (code format only)</label><textarea class="textarea code-area" id="efCodeAfter" name="codeAfter">' + e(r.codeAfter || '') + '</textarea></div>' +
      '<div class="field span-2"><label for="efDisclosure">Transparency note<span class="req">*</span></label><textarea class="textarea" id="efDisclosure" name="disclosure" required>' + e(r.disclosure || 'Recorded demonstration for this prototype. Not live model output.') + '</textarea></div>' +
      '<label class="check-field span-2"><input type="checkbox" name="featured"' + (r.featured ? ' checked' : '') + '><span>Mark as featured<small>Featured experiments are highlighted on the experiments page.</small></span></label>' +
    '</div></form>';
  }

  function collectExperiment(form) {
    const f = new FormData(form);
    const title = clean(f.get('title')); const cover = clean(f.get('cover'));
    const mode = clean(f.get('mode'));
    let gallery = lines(f.get('gallery')).map((line) => {
      const parts = line.split('|').map((s) => s.trim());
      return { src: parts[0] || cover, alt: parts[1] || title, caption: parts[2] || '' };
    }).filter((g) => g.src);
    if (!gallery.length) gallery = [{ src: cover, alt: title, caption: '' }];
    if ((mode === 'compare' || mode === 'beforeafter') && gallery.length < 2) gallery.push({ src: gallery[0].src, alt: title, caption: 'Second frame' });
    const steps = lines(f.get('steps')).map((line) => { const i = line.indexOf('|'); return i === -1 ? { title: line, text: '' } : { title: line.slice(0, i).trim(), text: line.slice(i + 1).trim() }; });
    const tools = Array.from(form.querySelector('[name="tools"]').selectedOptions).map((o) => o.value);
    return {
      title: title, category: clean(f.get('category')), mode: mode, level: clean(f.get('level')), date: clean(f.get('date')) || today(),
      duration: clean(f.get('duration')) || 'About 1 hour', cover: cover, tools: tools, excerpt: clean(f.get('excerpt')), description: clean(f.get('description')),
      prompt: clean(f.get('prompt')), gallery: gallery, steps: steps, results: lines(f.get('results')), takeaway: clean(f.get('takeaway')),
      script: clean(f.get('script')), language: clean(f.get('language')) || 'javascript', codeBefore: String(f.get('codeBefore') || '').trim(), codeAfter: String(f.get('codeAfter') || '').trim(),
      disclosure: clean(f.get('disclosure')), featured: form.querySelector('[name="featured"]').checked
    };
  }

  function serviceFormHtml(s) {
    const r = s || {};
    return '<form id="adminEntityForm" class="admin-form" novalidate><div class="form-grid">' +
      '<div class="field span-2"><label for="sfName">Service name<span class="req">*</span></label><input class="input" id="sfName" name="name" required value="' + e(r.name || '') + '"></div>' +
      '<div class="field"><label for="sfIcon">Icon</label><select class="select" id="sfIcon" name="icon">' + SERVICE_ICONS.map((n) => '<option value="' + n + '"' + ((r.icon || 'sparkles') === n ? ' selected' : '') + '>' + n + '</option>').join('') + '</select></div>' +
      '<div class="field"><label for="sfPrice">Starting price (USD)<span class="req">*</span></label><input class="input" id="sfPrice" name="startingPrice" type="number" min="0" step="1" required value="' + e(r.startingPrice != null ? r.startingPrice : 0) + '"><span class="hint">Use 0 to show “On request”.</span></div>' +
      '<div class="field"><label for="sfTimeline">Typical timeline</label><input class="input" id="sfTimeline" name="timeline" value="' + e(r.timeline || '') + '" placeholder="e.g. 5–7 business days"></div>' +
      '<div class="field"><label for="sfShort">Short description</label><input class="input" id="sfShort" name="short" value="' + e(r.short || '') + '" placeholder="One line for cards and search."></div>' +
      '<div class="field span-2"><label for="sfDescription">Full description</label><textarea class="textarea" id="sfDescription" name="description">' + e(r.description || '') + '</textarea></div>' +
      '<div class="field span-2"><label for="sfDeliverables">Deliverables</label><textarea class="textarea" id="sfDeliverables" name="deliverables" placeholder="One deliverable per line">' + e(nl(r.deliverables)) + '</textarea><span class="hint">One per line. Shown on the service card and detail view.</span></div>' +
      '<label class="check-field span-2"><input type="checkbox" name="featured"' + (r.featured ? ' checked' : '') + '><span>Show as a featured service<small>Kept for future homepage layouts; all services show on the services page.</small></span></label>' +
    '</div></form>';
  }

  function collectService(form, existing) {
    const f = new FormData(form);
    const record = {
      name: clean(f.get('name')), icon: clean(f.get('icon')) || 'sparkles', startingPrice: Number(f.get('startingPrice')) || 0,
      timeline: clean(f.get('timeline')), short: clean(f.get('short')), description: clean(f.get('description')),
      deliverables: lines(f.get('deliverables')), featured: form.querySelector('[name="featured"]').checked
    };
    if (existing) record.id = existing.id;
    return record;
  }

  function articleFormHtml(a) {
    const r = a || {};
    const d = Store.snapshot();
    const cats = Array.from(new Set(['News', 'Tutorials', 'Reviews', 'Comparisons', 'Industry', 'Beginner Guides'].concat(d.articles.map((z) => z.category))));
    return '<form id="adminEntityForm" class="admin-form" novalidate><div class="form-grid">' +
      '<div class="field span-2"><label for="afTitle">Title<span class="req">*</span></label><input class="input" id="afTitle" name="title" required value="' + e(r.title || '') + '"></div>' +
      '<div class="field"><label for="afSlug">URL slug</label><input class="input" id="afSlug" name="slug" value="' + e(r.slug || '') + '" placeholder="Generated from the title if empty"><span class="hint">Changing the slug changes the public article URL.</span></div>' +
      '<div class="field"><label for="afCategory">Category<span class="req">*</span></label><input class="input" id="afCategory" name="category" required list="articleCategoryList" value="' + e(r.category || 'News') + '">' + datalist('articleCategoryList', cats) + '</div>' +
      '<div class="field"><label for="afDate">Publication date</label><input class="input" id="afDate" name="date" type="date" value="' + e(r.date || today()) + '"></div>' +
      '<div class="field"><label for="afRead">Reading time</label><input class="input" id="afRead" name="readTime" value="' + e(r.readTime || '5 min') + '"></div>' +
      '<div class="field"><label for="afAuthor">Author</label><input class="input" id="afAuthor" name="author" value="' + e(r.author || 'NEXORA Editorial') + '"></div>' +
      '<div class="field"><label for="afCover">Cover image path</label><input class="input" id="afCover" name="cover" list="imagePaths" value="' + e(r.cover || '/assets/images/cover-landscape.jpg') + '">' + datalist('imagePaths', IMAGE_PATHS) + '</div>' +
      '<div class="field span-2"><label for="afExcerpt">Excerpt<span class="req">*</span></label><textarea class="textarea" id="afExcerpt" name="excerpt" required style="min-height:74px">' + e(r.excerpt || '') + '</textarea></div>' +
      '<div class="field span-2"><label for="afBody">Article body<span class="req">*</span></label><textarea class="textarea code-area" id="afBody" name="body" required style="min-height:260px" placeholder="## Heading&#10;Paragraph text&#10;&#10;- A list item&#10;- Another item&#10;&#10;> A pull quote">' + e(r.body || '') + '</textarea><span class="hint">Format: <code>## Heading</code>, blank line between paragraphs, <code>- item</code> for lists, <code>&gt; quote</code> for pull quotes, <code>**bold**</code> for emphasis, triple backticks for code blocks.</span></div>' +
      '<label class="check-field span-2"><input type="checkbox" name="featured"' + (r.featured ? ' checked' : '') + '><span>Featured article<small>Featured articles can appear in the large feature slot on the Resources page.</small></span></label>' +
    '</div></form>';
  }

  function collectArticle(form) {
    const f = new FormData(form);
    return {
      title: clean(f.get('title')), slug: clean(f.get('slug')) || NX.slugify(clean(f.get('title'))), category: clean(f.get('category')),
      date: clean(f.get('date')) || today(), readTime: clean(f.get('readTime')) || '5 min', author: clean(f.get('author')) || 'NEXORA Editorial',
      cover: clean(f.get('cover')) || '/assets/images/cover-landscape.jpg', excerpt: clean(f.get('excerpt')), body: String(f.get('body') || '').trim(),
      featured: form.querySelector('[name="featured"]').checked
    };
  }

  /* ====================================================================== */
  /* Form dialogs and CRUD actions                                          */
  /* ====================================================================== */
  function openFormDialog(opts) {
    const card = openDialog({
      kicker: opts.isEdit ? 'Edit record' : 'Add new record', title: opts.title, subtitle: opts.subtitle, size: 'wide', body: opts.bodyHtml,
      footer: '<span class="left left-note">Fields marked * are required. Changes save in this browser only.</span>' +
        (opts.previewDraft ? '<button type="button" class="btn btn-secondary" data-preview-draft>' + ic('eye') + ' Preview draft</button>' : '') +
        '<button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>' +
        '<button type="submit" form="adminEntityForm" class="btn btn-primary" data-save-btn>' + ic('save') + ' Save ' + e(opts.entityLabel || 'record') + '</button>'
    });
    const form = card.querySelector('#adminEntityForm');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const btn = card.querySelector('[data-save-btn]');
      const original = btn.innerHTML;
      btn.disabled = true; btn.innerHTML = '<span class="spinner" style="width:15px;height:15px;border-width:2px"></span> Saving…';
      try {
        await opts.onSave(form);
      } catch (error) {
        btn.disabled = false; btn.innerHTML = original;
        NX.toast('Could not save: ' + (error && error.message ? error.message : 'unknown error'));
      }
    });
    const draftBtn = card.querySelector('[data-preview-draft]');
    if (draftBtn && opts.previewDraft) {
      draftBtn.addEventListener('click', () => {
        if (!form.reportValidity()) return;
        try {
          const draft = opts.previewDraft.collect(form);
          openPreview(opts.previewDraft.title(draft), opts.previewDraft.html(draft), 'Unsaved draft. Close this preview to continue editing, or save the form to publish it on the public site.');
        } catch (error) { NX.toast('Preview failed: ' + error.message); }
      });
    }
    return form;
  }

  function openModelForm(existing) {
    const isEdit = !!existing;
    openFormDialog({
      title: isEdit ? 'Edit model: ' + existing.name : 'Add a new AI model', isEdit: isEdit, entityLabel: 'model',
      subtitle: isEdit ? 'Update the catalog entry. Related experiment and compare links follow automatically.' : 'Create a catalog entry. Leave verification notes in the fields so visitors can see what is fact and what is opinion.',
      bodyHtml: modelFormHtml(existing),
      previewDraft: { collect: (form) => collectModel(form), title: (m) => (m.name || 'Untitled model') + ' — draft preview', html: (m) => previewModel(m, true) },
      onSave: async (form) => {
        const record = collectModel(form);
        if (isEdit) await Store.update('models', existing.id, record); else await Store.create('models', record);
        closeDialog(); NX.toast(isEdit ? 'Model updated' : 'Model added to the catalog'); draw();
      }
    });
  }

  function openCategoryForm(existing) {
    const isEdit = !!existing;
    openFormDialog({
      title: isEdit ? 'Edit category: ' + existing.name : 'Add a new category', isEdit: isEdit, entityLabel: 'category',
      subtitle: 'Categories group models in the directory, search filters and compare view.',
      bodyHtml: categoryFormHtml(existing),
      onSave: async (form) => {
        const f = new FormData(form);
        const record = { name: clean(f.get('name')), icon: clean(f.get('icon')) || 'grid', blurb: clean(f.get('blurb')) };
        if (isEdit) await Store.update('categories', existing.id, record); else await Store.create('categories', record);
        closeDialog(); NX.toast(isEdit ? 'Category updated' : 'Category added'); draw();
      }
    });
  }

  function openExperimentForm(existing) {
    const isEdit = !!existing;
    openFormDialog({
      title: isEdit ? 'Edit experiment: ' + existing.title : 'Add a new experiment', isEdit: isEdit, entityLabel: 'experiment',
      subtitle: 'Experiments are recorded demonstrations. Always keep the transparency note accurate.',
      bodyHtml: experimentFormHtml(existing),
      previewDraft: { collect: (form) => collectExperiment(form), title: (x) => (x.title || 'Untitled experiment') + ' — draft preview', html: (x) => previewExperiment(x, true) },
      onSave: async (form) => {
        const record = collectExperiment(form);
        if (isEdit) await Store.update('experiments', existing.id, record); else await Store.create('experiments', record);
        closeDialog(); NX.toast(isEdit ? 'Experiment updated' : 'Experiment added'); draw();
      }
    });
  }

  function openServiceForm(existing) {
    const isEdit = !!existing;
    openFormDialog({
      title: isEdit ? 'Edit service: ' + existing.name : 'Add a new service', isEdit: isEdit, entityLabel: 'service',
      subtitle: 'Starting prices are editable here. The public services page updates immediately in this browser.',
      bodyHtml: serviceFormHtml(existing),
      previewDraft: { collect: (form) => collectService(form, existing), title: (s) => (s.name || 'Untitled service') + ' — draft preview', html: (s) => previewService(s, true) },
      onSave: async (form) => {
        const record = collectService(form, existing);
        if (isEdit) await Store.update('services', existing.id, record); else await Store.create('services', record);
        closeDialog(); NX.toast(isEdit ? 'Service updated' : 'Service added'); draw();
      }
    });
  }

  function openArticleForm(existing) {
    const isEdit = !!existing;
    openFormDialog({
      title: isEdit ? 'Edit article: ' + existing.title : 'Add a new article', isEdit: isEdit, entityLabel: 'article',
      subtitle: 'Write in the simple format described under the body field. Use Preview draft to check the rendered result.',
      bodyHtml: articleFormHtml(existing),
      previewDraft: { collect: (form) => collectArticle(form), title: (a) => (a.title || 'Untitled article') + ' — draft preview', html: (a) => previewArticle(a, true) },
      onSave: async (form) => {
        const record = collectArticle(form);
        const saved = isEdit ? await Store.update('articles', existing.id, record) : await Store.create('articles', record);
        closeDialog(); NX.toast(isEdit ? 'Article updated' : 'Article published to the demo library'); draw();
      }
    });
  }

  async function removeRecord(resource, id, opts) {
    const ok = await askConfirm({ title: opts.title, message: opts.message, confirmLabel: opts.confirmLabel || 'Delete', danger: true });
    if (!ok) return;
    try {
      await Store.remove(resource, id);
      NX.toast(opts.toast || 'Record deleted');
      draw();
    } catch (error) { NX.toast(error.message); }
  }

  function openRequestDialog(r) {
    const safe = (v) => e(v == null ? '' : v);
    openDialog({
      kicker: 'Customer request', title: 'Request ' + r.id, subtitle: r.createdAt ? 'Received ' + NX.formatDateTime(r.createdAt) : '', size: 'wide',
      body: '<div class="admin-preview">' +
        (r.isSample ? '<div class="admin-banner">' + ic('info') + '<span><strong>Sample request.</strong> This seeded row is a demo and was not sent by a customer.</span></div>' : '') +
        '<div class="preview-grid"><div class="preview-box"><h4>From</h4><p><strong>' + safe(r.name) + '</strong><br>' + safe(r.email) + '</p></div><div class="preview-box"><h4>Service and status</h4><p>' + safe(r.service) + '<br><span class="badge badge-outline" style="margin-top:6px">' + safe(r.status) + '</span></p></div></div>' +
        '<div class="preview-box"><h4>Subject</h4><p>' + safe(r.subject) + '</p></div>' +
        '<div class="preview-box"><h4>Message</h4><p style="white-space:pre-wrap">' + safe(r.message) + '</p></div>' +
        '<div class="admin-banner">' + ic('lock') + '<span>This request is saved in this browser only. It was not emailed to anyone. Change its status in the table on the Customer Requests page.</span></div>' +
      '</div>',
      footer: '<button type="button" class="btn btn-primary" data-modal-close>Close request</button>'
    });
  }

  /* ====================================================================== */
  /* Section renderers                                                      */
  /* ====================================================================== */
  function pageIntro(title, text, actionHtml) {
    return '<div class="admin-section-intro"><div><h2>' + e(title) + '</h2><p>' + e(text) + '</p></div>' + (actionHtml || '') + '</div>';
  }
  function iconAction(act, id, iconName, label, extraClass) {
    return '<button type="button" class="icon-btn' + (extraClass ? ' ' + extraClass : '') + '" data-act="' + act + '" data-id="' + e(id) + '" aria-label="' + e(label) + '" title="' + e(label) + '">' + ic(iconName) + '</button>';
  }

  function overviewHtml() {
    const d = Store.snapshot();
    const newRequests = d.requests.filter((r) => r.status === 'New').length;
    const stats = [
      ['layers', 'Models', d.models.length, 'in ' + d.categories.length + ' categories', 'lime'],
      ['play', 'Experiments', d.experiments.length, 'recorded demonstrations', ''],
      ['book', 'Articles', d.articles.length, 'in the resource library', ''],
      ['briefcase', 'Services', d.services.length, 'with editable starting prices', ''],
      ['filter', 'Categories', d.categories.length, 'directory groupings', ''],
      ['inbox', 'New requests', newRequests, 'of ' + d.requests.length + ' total', 'lime']
    ];
    const maxCount = Math.max(1, ...d.categories.map((c) => d.models.filter((m) => m.category === c.id).length));
    const byCategory = d.categories.map((c) => {
      const count = d.models.filter((m) => m.category === c.id).length;
      return '<div class="bar-row"><span class="bar-label">' + e(c.name) + '</span><span class="bar-track"><span class="bar-fill" style="width:' + Math.round((count / maxCount) * 100) + '%"></span></span><span class="bar-count">' + count + '</span></div>';
    }).join('');
    const pricing = ['Free', 'Freemium', 'Paid'].map((p) => [p, d.models.filter((m) => m.pricing === p).length]);
    const recent = d.requests.slice().sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 5);
    const recentRows = recent.length ? '<div class="table-scroll"><table class="admin-table"><thead><tr><th scope="col">Ref</th><th scope="col">From</th><th scope="col">Service</th><th scope="col">Status</th></tr></thead><tbody>' +
      recent.map((r) => '<tr><td><span class="ref">' + e(r.id) + '</span>' + (r.isSample ? '<span class="sample-pill">Sample</span>' : '') + '</td><td><strong>' + e(r.name) + '</strong><span class="email">' + e(r.email) + '</span></td><td>' + e(r.service) + '</td><td><span class="badge badge-' + (r.status === 'New' ? 'lime' : 'outline') + '">' + e(r.status) + '</span></td></tr>').join('') +
      '</tbody></table></div>' : '<div class="empty-state" style="padding:28px 18px"><span class="icon-tile">' + ic('inbox') + '</span><h3 style="font-size:1.05rem">No requests yet</h3><p>Submissions from the contact and service forms on this site appear here.</p></div>';

    return '<div class="admin-stack">' +
      '<div class="admin-banner">' + ic('lock') + '<span><strong>Local prototype only.</strong> Changes are stored in this browser with LocalStorage. There is no real sign-in, no shared database and no email delivery. Do not use this dashboard for private or live customer data.</span></div>' +
      '<div class="stat-grid">' + stats.map((s) => '<div class="admin-stat ' + s[4] + '"><span class="stat-icon">' + ic(s[0]) + '</span><span class="stat-value">' + s[2] + '</span><span class="stat-label">' + e(s[1]) + '</span><span class="stat-note">' + e(s[3]) + '</span></div>').join('') + '</div>' +
      '<div class="overview-grid">' +
        '<div class="admin-card"><div class="admin-card-head"><div><h2>Recent customer requests</h2><p>From the contact and service forms on this browser.</p></div><button type="button" class="btn btn-secondary btn-sm" data-goto="requests">View all requests ' + ic('arrow-right', 'icon icon-sm') + '</button></div><div class="admin-card-body" style="padding-inline:0;padding-bottom:6px">' + recentRows + '</div></div>' +
        '<div class="admin-card"><div class="admin-card-head"><div><h2>Quick actions</h2><p>Common edits, one click away.</p></div></div><div class="admin-card-body"><div class="quick-grid">' +
          '<button type="button" class="quick-btn" data-act="new-model"><span class="icon-tile lime">' + ic('plus') + '</span><span>Add new model<small>Grow the directory</small></span></button>' +
          '<button type="button" class="quick-btn" data-act="new-article"><span class="icon-tile">' + ic('book') + '</span><span>Write an article<small>Publish to Resources</small></span></button>' +
          '<button type="button" class="quick-btn" data-act="new-experiment"><span class="icon-tile">' + ic('play') + '</span><span>Add experiment<small>Record a new workflow</small></span></button>' +
          '<button type="button" class="quick-btn" data-goto="services"><span class="icon-tile">' + ic('briefcase') + '</span><span>Edit service prices<small>Starting prices are editable</small></span></button>' +
        '</div></div></div>' +
      '</div>' +
      '<div class="admin-card"><div class="admin-card-head"><div><h2>Catalog at a glance</h2><p>Models per category, plus the pricing label mix.</p></div><button type="button" class="btn btn-secondary btn-sm" data-goto="models">Manage models ' + ic('arrow-right', 'icon icon-sm') + '</button></div><div class="admin-card-body"><div class="bar-list">' + byCategory + '</div><div class="pricing-mix">' + pricing.map((p) => '<span>' + NX.priceBadge(p[0]) + '<strong>' + p[1] + '</strong></span>').join('') + '</div></div></div>' +
    '</div>';
  }

  function modelsHtml() {
    const d = Store.snapshot();
    const q = state.models.q.trim().toLowerCase();
    const list = d.models.slice().filter((m) => {
      if (state.models.category !== 'all' && m.category !== state.models.category) return false;
      if (!q) return true;
      return [m.name, m.provider, m.tagline, m.bestFor, NX.categoryLabel(m.category), m.pricing].join(' ').toLowerCase().indexOf(q) !== -1;
    }).sort((a, b) => (b.popularity || 0) - (a.popularity || 0));
    const catOptions = '<option value="all">All categories</option>' + d.categories.map((c) => '<option value="' + e(c.id) + '"' + (state.models.category === c.id ? ' selected' : '') + '>' + e(c.name) + '</option>').join('');
    const rows = list.map((m) => '<tr>' +
      '<td><div class="cell-title"><span class="mini-art">' + NX.modelArt(m) + '</span><div><strong>' + e(m.name) + '</strong><span>' + e(m.provider) + (m.oldName ? ' · ' + e(m.oldName) : '') + '</span></div></div></td>' +
      '<td>' + e(NX.categoryLabel(m.category)) + '</td><td>' + NX.priceBadge(m.pricing) + '</td><td>' + (m.editorScore ? e(Number(m.editorScore).toFixed(1)) : '—') + '</td><td class="nowrap">' + e(NX.formatDate(m.added)) + '</td>' +
      '<td class="col-actions"><div class="row-actions">' + iconAction('preview-model', m.id, 'eye', 'Preview ' + m.name) + iconAction('edit-model', m.id, 'edit', 'Edit ' + m.name) + iconAction('delete-model', m.id, 'trash', 'Delete ' + m.name, 'danger') + '</div></td></tr>').join('');
    return pageIntro('Manage AI Models', 'Search, filter, preview, edit, add or delete catalog entries. Every change appears on the public site in this browser.', '<button type="button" class="btn btn-primary" data-act="new-model">' + ic('plus') + ' Add New Model</button>') +
      '<div class="admin-card"><div class="admin-card-body">' +
        '<div class="admin-toolbar"><div class="input-wrap">' + ic('search') + '<label class="sr-only" for="modelsSearch">Search models</label><input class="input" id="modelsSearch" type="search" data-admin-search="models" value="' + e(state.models.q) + '" placeholder="Search by name, provider, category…" autocomplete="off"></div>' +
        '<label class="sr-only" for="modelsCategoryFilter">Filter by category</label><select class="select" id="modelsCategoryFilter" data-admin-filter="models.category">' + catOptions + '</select><span class="spacer"></span><span class="small muted">' + list.length + ' of ' + d.models.length + ' models</span></div>' +
        (rows ? '<div class="table-scroll"><table class="admin-table"><thead><tr><th scope="col">Model</th><th scope="col">Category</th><th scope="col">Pricing</th><th scope="col">Score</th><th scope="col">Added</th><th scope="col" class="col-actions">Actions</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty-state"><span class="icon-tile">' + ic('search') + '</span><h3>No models match</h3><p>Try a different search or category filter, or add a new model.</p></div>') +
      '</div></div>';
  }

  function categoriesHtml() {
    const d = Store.snapshot();
    const rows = d.categories.map((c) => {
      const count = d.models.filter((m) => m.category === c.id).length;
      return '<tr><td><div class="cell-title"><span class="icon-tile lime" style="width:40px;height:40px;border-radius:11px">' + ic(c.icon || 'grid') + '</span><div><strong>' + e(c.name) + '</strong><span class="cell-trunc" style="max-width:360px;white-space:normal">' + e(c.blurb || '') + '</span></div></div></td>' +
        '<td><span class="ref">' + e(c.id) + '</span></td><td><span class="badge badge-outline">' + count + ' model' + (count === 1 ? '' : 's') + '</span></td>' +
        '<td class="col-actions"><div class="row-actions">' + iconAction('edit-category', c.id, 'edit', 'Edit ' + c.name) + iconAction('delete-category', c.id, 'trash', 'Delete ' + c.name, 'danger') + '</div></td></tr>';
    }).join('');
    return pageIntro('Manage Categories', 'Categories power the directory filters, category tiles and compare labels. A category in use cannot be deleted until its models are moved.', '<button type="button" class="btn btn-primary" data-act="new-category">' + ic('plus') + ' Add Category</button>') +
      '<div class="admin-card"><div class="admin-card-body">' + (rows ? '<div class="table-scroll"><table class="admin-table"><thead><tr><th scope="col">Category</th><th scope="col">URL id</th><th scope="col">Models</th><th scope="col" class="col-actions">Actions</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty-state"><h3>No categories yet</h3><p>Add a category before adding models.</p></div>') + '</div></div>';
  }

  function experimentsHtml() {
    const d = Store.snapshot();
    const q = state.experiments.q.trim().toLowerCase();
    const list = d.experiments.slice().filter((x) => !q || [x.title, x.category, x.excerpt, x.level].join(' ').toLowerCase().indexOf(q) !== -1).sort(sortedByDateDesc('date'));
    const modeLabel = (mode) => { const found = EXP_MODES.find((m) => m[0] === mode); return found ? found[1] : mode; };
    const rows = list.map((x) => '<tr><td><div class="cell-title"><img class="admin-thumb" src="' + e(x.cover) + '" alt="" loading="lazy"><div><strong>' + e(x.title) + '</strong><span>' + e(x.excerpt || '') + '</span></div></div></td>' +
      '<td>' + e(x.category) + '</td><td class="cell-trunc" title="' + e(modeLabel(x.mode)) + '">' + e(modeLabel(x.mode)) + '</td><td>' + (x.tools || []).length + '</td><td class="nowrap">' + e(NX.formatDate(x.date)) + '</td>' +
      '<td class="col-actions"><div class="row-actions">' + iconAction('preview-experiment', x.id, 'eye', 'Preview ' + x.title) + iconAction('edit-experiment', x.id, 'edit', 'Edit ' + x.title) + iconAction('delete-experiment', x.id, 'trash', 'Delete ' + x.title, 'danger') + '</div></td></tr>').join('');
    return pageIntro('Manage Experiments', 'Recorded demonstrations with steps, tools and transparency notes. Add a new experiment or update an existing walkthrough.', '<button type="button" class="btn btn-primary" data-act="new-experiment">' + ic('plus') + ' Add Experiment</button>') +
      '<div class="admin-card"><div class="admin-card-body"><div class="admin-toolbar"><div class="input-wrap">' + ic('search') + '<label class="sr-only" for="experimentsSearch">Search experiments</label><input class="input" id="experimentsSearch" type="search" data-admin-search="experiments" value="' + e(state.experiments.q) + '" placeholder="Search experiments…" autocomplete="off"></div><span class="spacer"></span><span class="small muted">' + list.length + ' of ' + d.experiments.length + ' experiments</span></div>' +
      (rows ? '<div class="table-scroll"><table class="admin-table"><thead><tr><th scope="col">Experiment</th><th scope="col">Category</th><th scope="col">Format</th><th scope="col">Tools</th><th scope="col">Published</th><th scope="col" class="col-actions">Actions</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty-state"><span class="icon-tile">' + ic('play') + '</span><h3>No experiments match</h3><p>Clear the search or add a new experiment.</p></div>') + '</div></div>';
  }

  function servicesHtml() {
    const d = Store.snapshot();
    const q = state.services.q.trim().toLowerCase();
    const list = d.services.filter((s) => !q || [s.name, s.short, s.description].join(' ').toLowerCase().indexOf(q) !== -1);
    const rows = list.map((s) => '<tr><td><div class="cell-title"><span class="icon-tile lime" style="width:40px;height:40px;border-radius:11px">' + ic(s.icon || 'sparkles') + '</span><div><strong>' + e(s.name) + '</strong><span>' + e(s.short || '') + '</span></div></div></td>' +
      '<td><strong style="color:var(--text)">' + (Number(s.startingPrice) > 0 ? 'From $' + Number(s.startingPrice).toLocaleString('en-US') : 'On request') + '</strong></td><td class="nowrap">' + e(s.timeline || '—') + '</td><td>' + (s.deliverables || []).length + '</td>' +
      '<td class="col-actions"><div class="row-actions">' + iconAction('preview-service', s.id, 'eye', 'Preview ' + s.name) + iconAction('edit-service', s.id, 'edit', 'Edit ' + s.name) + iconAction('delete-service', s.id, 'trash', 'Delete ' + s.name, 'danger') + '</div></td></tr>').join('');
    return pageIntro('Manage Services', 'Edit descriptions, deliverables, timelines and starting prices. Starting prices are stored as numbers in USD; set 0 to show “On request”.', '<button type="button" class="btn btn-primary" data-act="new-service">' + ic('plus') + ' Add Service</button>') +
      '<div class="admin-card"><div class="admin-card-body"><div class="admin-toolbar"><div class="input-wrap">' + ic('search') + '<label class="sr-only" for="servicesSearch">Search services</label><input class="input" id="servicesSearch" type="search" data-admin-search="services" value="' + e(state.services.q) + '" placeholder="Search services…" autocomplete="off"></div><span class="spacer"></span><span class="small muted">' + list.length + ' of ' + d.services.length + ' services</span></div>' +
      (rows ? '<div class="table-scroll"><table class="admin-table"><thead><tr><th scope="col">Service</th><th scope="col">Starting price</th><th scope="col">Timeline</th><th scope="col">Deliverables</th><th scope="col" class="col-actions">Actions</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty-state"><span class="icon-tile">' + ic('briefcase') + '</span><h3>No services match</h3><p>Clear the search or add a new service.</p></div>') + '</div></div>';
  }

  function articlesHtml() {
    const d = Store.snapshot();
    const q = state.articles.q.trim().toLowerCase();
    const list = d.articles.slice().filter((a) => !q || [a.title, a.category, a.excerpt, a.author, a.body].join(' ').toLowerCase().indexOf(q) !== -1).sort(sortedByDateDesc('date'));
    const rows = list.map((a) => '<tr><td><div class="cell-title"><img class="admin-thumb" src="' + e(a.cover) + '" alt="" loading="lazy"><div><strong>' + e(a.title) + '</strong><span>/pages/article.html?slug=' + e(a.slug) + '</span></div></div></td>' +
      '<td>' + e(a.category) + '</td><td class="nowrap">' + e(NX.formatDate(a.date)) + '</td><td class="nowrap">' + e(a.readTime) + '</td><td>' + (a.featured ? '<span class="badge badge-lime">Featured</span>' : '<span class="badge badge-outline">Standard</span>') + '</td>' +
      '<td class="col-actions"><div class="row-actions">' + iconAction('preview-article', a.id, 'eye', 'Preview ' + a.title) + iconAction('edit-article', a.id, 'edit', 'Edit ' + a.title) + iconAction('delete-article', a.id, 'trash', 'Delete ' + a.title, 'danger') + '</div></td></tr>').join('');
    return pageIntro('Manage Articles', 'Write, preview and publish articles to the Resources library. Article bodies use a small heading, list and quote format, so no HTML editor is needed.', '<button type="button" class="btn btn-primary" data-act="new-article">' + ic('plus') + ' Add Article</button>') +
      '<div class="admin-card"><div class="admin-card-body"><div class="admin-toolbar"><div class="input-wrap">' + ic('search') + '<label class="sr-only" for="articlesSearch">Search articles</label><input class="input" id="articlesSearch" type="search" data-admin-search="articles" value="' + e(state.articles.q) + '" placeholder="Search articles by title, category or body…" autocomplete="off"></div><span class="spacer"></span><span class="small muted">' + list.length + ' of ' + d.articles.length + ' articles</span></div>' +
      (rows ? '<div class="table-scroll"><table class="admin-table"><thead><tr><th scope="col">Article</th><th scope="col">Category</th><th scope="col">Published</th><th scope="col">Read time</th><th scope="col">Status</th><th scope="col" class="col-actions">Actions</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty-state"><span class="icon-tile">' + ic('book') + '</span><h3>No articles match</h3><p>Clear the search or add a new article.</p></div>') + '</div></div>';
  }

  function requestsHtml() {
    const d = Store.snapshot();
    const q = state.requests.q.trim().toLowerCase();
    const list = d.requests.slice().filter((r) => {
      if (state.requests.status !== 'all' && r.status !== state.requests.status) return false;
      if (!q) return true;
      return [r.id, r.name, r.email, r.subject, r.service, r.message].join(' ').toLowerCase().indexOf(q) !== -1;
    }).sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
    const rows = list.map((r) => '<tr><td><span class="ref">' + e(r.id) + '</span>' + (r.isSample ? '<span class="sample-pill">Sample</span>' : '') + '</td>' +
      '<td><strong style="color:var(--text)">' + e(r.name) + '</strong><span class="email">' + e(r.email) + '</span></td><td>' + e(r.service) + '</td><td class="cell-trunc" title="' + e(r.subject) + '">' + e(r.subject) + '</td>' +
      '<td><label class="sr-only" for="status-' + e(r.id) + '">Status for request ' + e(r.id) + '</label><select class="select status-select" id="status-' + e(r.id) + '" data-request-status data-id="' + e(r.id) + '">' + REQUEST_STATUSES.map((s) => '<option value="' + s + '"' + (r.status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select></td>' +
      '<td class="nowrap">' + e(NX.formatDateTime(r.createdAt)) + '</td>' +
      '<td class="col-actions"><div class="row-actions">' + iconAction('view-request', r.id, 'eye', 'View request ' + r.id) + iconAction('delete-request', r.id, 'trash', 'Delete request ' + r.id, 'danger') + '</div></td></tr>').join('');
    return pageIntro('Manage Customer Requests', 'Requests submitted through the contact and service forms on this site. They stay in this browser and are not emailed. Change a status to track progress.', '') +
      '<div class="admin-banner" style="margin-bottom:16px">' + ic('info') + '<span><strong>Prototype workflow:</strong> a request submitted on the public Contact page appears here in the same browser. Use a real backend before collecting live customer data.</span></div>' +
      '<div class="admin-card"><div class="admin-card-body"><div class="admin-toolbar"><div class="input-wrap">' + ic('search') + '<label class="sr-only" for="requestsSearch">Search requests</label><input class="input" id="requestsSearch" type="search" data-admin-search="requests" value="' + e(state.requests.q) + '" placeholder="Search by ref, name, email or subject…" autocomplete="off"></div>' +
      '<label class="sr-only" for="requestsStatusFilter">Filter by status</label><select class="select" id="requestsStatusFilter" data-admin-filter="requests.status"><option value="all">All statuses</option>' + REQUEST_STATUSES.map((s) => '<option value="' + s + '"' + (state.requests.status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select><span class="spacer"></span><span class="small muted">' + list.length + ' of ' + d.requests.length + ' requests</span></div>' +
      (rows ? '<div class="table-scroll"><table class="admin-table"><thead><tr><th scope="col">Ref</th><th scope="col">From</th><th scope="col">Service</th><th scope="col">Subject</th><th scope="col">Status</th><th scope="col">Received</th><th scope="col" class="col-actions">Actions</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '<div class="empty-state"><span class="icon-tile">' + ic('inbox') + '</span><h3>' + (d.requests.length ? 'No requests match these filters' : 'No customer requests yet') + '</h3><p>' + (d.requests.length ? 'Try a different search or status filter.' : 'Submit the contact form on the public site in this browser to see a request appear here.') + '</p></div>') + '</div></div>';
  }

  function settingsHtml() {
    const s = Store.snapshot().settings;
    return pageIntro('Website Settings', 'Edit public site text and contact details, set the default theme, and manage the local prototype database.', '') +
      '<div class="settings-grid">' +
        '<div class="admin-card"><div class="admin-card-head"><div><h2>Site settings</h2><p>Used by the header, footer, newsletter block and contact page.</p></div></div><div class="admin-card-body">' +
          '<form id="settingsForm" class="admin-form" novalidate><div class="form-grid">' +
            '<div class="field"><label for="stName">Site name<span class="req">*</span></label><input class="input" id="stName" name="siteName" required value="' + e(s.siteName || '') + '"></div>' +
            '<div class="field"><label for="stTagline">Tagline</label><input class="input" id="stTagline" name="tagline" value="' + e(s.tagline || '') + '"></div>' +
            '<div class="field span-2"><label for="stDesc">Site description</label><textarea class="textarea" id="stDesc" name="description" style="min-height:78px">' + e(s.description || '') + '</textarea></div>' +
            '<div class="field"><label for="stEmail">Contact email (placeholder welcome)<span class="req">*</span></label><input class="input" id="stEmail" name="contactEmail" type="email" required value="' + e(s.contactEmail || '') + '"></div>' +
            '<div class="field"><label for="stTheme">Default theme for new visitors</label><select class="select" id="stTheme" name="defaultTheme">' + optionsHtml([['light', 'Light'], ['dark', 'Dark']], s.defaultTheme || 'light') + '</select></div>' +
            '<div class="field span-2"><label for="stReply">Response note</label><input class="input" id="stReply" name="replyNote" value="' + e(s.replyNote || '') + '"></div>' +
            '<div class="field span-2"><label for="stNewsTitle">Newsletter title</label><input class="input" id="stNewsTitle" name="newsletterTitle" value="' + e(s.newsletterTitle || '') + '"></div>' +
            '<div class="field span-2"><label for="stNewsText">Newsletter description</label><textarea class="textarea" id="stNewsText" name="newsletterText" style="min-height:78px">' + e(s.newsletterText || '') + '</textarea></div>' +
            '<div class="field span-2"><label for="stAnnounce">Announcement bar text</label><input class="input" id="stAnnounce" name="announcement" value="' + e(s.announcement || '') + '" placeholder="Leave empty to hide the bar"></div>' +
            '<div class="field span-2"><label for="stAnnounceLink">Announcement link</label><input class="input" id="stAnnounceLink" name="announcementLink" value="' + e(s.announcementLink || '') + '" placeholder="/pages/models.html"></div>' +
            '<div class="span-2"><button type="submit" class="btn btn-primary">' + ic('save') + ' Save settings</button></div>' +
          '</div></form>' +
        '</div></div>' +
        '<div class="admin-stack">' +
          '<div class="admin-card"><div class="admin-card-head"><div><h2>Prototype data</h2><p>Backup, restore or reset everything saved in this browser.</p></div></div><div class="admin-card-body"><div class="data-actions">' +
            '<button type="button" class="btn btn-secondary" data-act="export-data">' + ic('download') + ' Export content as JSON</button>' +
            '<label class="import-label" for="importFile">' + ic('upload') + ' Import content from JSON<input id="importFile" type="file" accept="application/json,.json" data-import-input></label>' +
            '<button type="button" class="btn btn-secondary" data-act="reset-data">' + ic('refresh') + ' Reset demo content</button>' +
          '</div><p class="small muted" style="margin-top:12px;line-height:1.6">Export gives you a portable backup of models, categories, experiments, services, articles, requests and settings. Favorites and theme choice are not included.</p></div></div>' +
          '<div class="admin-banner">' + ic('lock') + '<span><strong>What LocalStorage cannot do:</strong> real admin login, shared data across devices or teammates, safe customer data, email delivery, file uploads or audit logs. The data layer in <code>/assets/js/store.js</code> is ready to be replaced by a backend such as Supabase with server-side auth and row-level security.</span></div>' +
        '</div>' +
      '</div>';
  }

  /* ====================================================================== */
  /* Render and events                                                      */
  /* ====================================================================== */
  function setActiveNav() {
    document.querySelectorAll('.admin-nav-btn').forEach((btn) => {
      const is = btn.getAttribute('data-section') === state.section;
      btn.classList.toggle('is-active', is);
      if (is) btn.setAttribute('aria-current', 'page'); else btn.removeAttribute('aria-current');
    });
  }

  function updateCounts() {
    const d = Store.snapshot();
    const setCount = (name, value, alert) => {
      document.querySelectorAll('[data-count="' + name + '"]').forEach((el) => { el.textContent = String(value); if (alert) el.classList.toggle('has-items', value > 0); });
    };
    setCount('models', d.models.length, false); setCount('categories', d.categories.length, false); setCount('experiments', d.experiments.length, false);
    setCount('services', d.services.length, false); setCount('articles', d.articles.length, false); setCount('requests', d.requests.filter((r) => r.status === 'New').length, true);
  }

  function draw() {
    if (!TITLES[state.section]) state.section = 'overview';
    const title = TITLES[state.section];
    const h1 = document.getElementById('adminPageTitle'); if (h1) h1.textContent = title;
    document.title = title + ' — NEXORA AI Admin Prototype';
    setActiveNav(); updateCounts();
    let html = '';
    switch (state.section) {
      case 'models': html = modelsHtml(); break;
      case 'categories': html = categoriesHtml(); break;
      case 'experiments': html = experimentsHtml(); break;
      case 'services': html = servicesHtml(); break;
      case 'articles': html = articlesHtml(); break;
      case 'requests': html = requestsHtml(); break;
      case 'settings': html = settingsHtml(); break;
      default: html = overviewHtml();
    }
    root.innerHTML = '<div class="admin-stack">' + html + '</div>';
    root.classList.remove('page-loading');
    const active = document.activeElement; // nothing to restore here; redrawKeepFocus handles search inputs
    return active;
  }

  function redrawKeepFocus(id) {
    const el = document.activeElement;
    const start = el && typeof el.selectionStart === 'number' ? el.selectionStart : null;
    draw();
    const next = document.getElementById(id);
    if (next) {
      next.focus({ preventScroll: true });
      if (start !== null && typeof next.setSelectionRange === 'function') { try { next.setSelectionRange(start, start); } catch (error) { /* ignore */ } }
    }
  }

  async function exportData() {
    try {
      const data = await Store.exportAll();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a'); link.href = url; link.download = 'nexora-ai-content-' + today() + '.json';
      document.body.appendChild(link); link.click(); link.remove(); window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      NX.toast('Content exported as a JSON backup');
    } catch (error) { NX.toast('Export failed: ' + error.message); }
  }

  async function importData(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    let parsed;
    try { parsed = JSON.parse(await file.text()); } catch (error) { input.value = ''; NX.toast('That file is not valid JSON'); return; }
    input.value = '';
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.models) || !Array.isArray(parsed.categories)) { NX.toast('Import needs at least models and categories arrays'); return; }
    const ok = await askConfirm({ title: 'Import and replace content?', message: 'This replaces all models, categories, experiments, services, articles, requests and settings in this browser with the file contents. Export a backup first if you are unsure.', confirmLabel: 'Import and replace', danger: true });
    if (!ok) return;
    try { await Store.importAll(parsed); NX.toast('Content imported from JSON'); draw(); } catch (error) { NX.toast('Import failed: ' + error.message); }
  }

  async function resetData() {
    const ok = await askConfirm({ title: 'Reset all demo content?', message: 'Every content change made in this browser is removed and the original catalog, services, experiments and articles are restored. Favorites and theme choice are kept.', confirmLabel: 'Reset demo content', danger: true });
    if (!ok) return;
    try { await Store.reset(); NX.toast('Original demo content restored'); draw(); } catch (error) { NX.toast('Reset failed: ' + error.message); }
  }

  function bindEvents() {
    // Sidebar
    const nav = document.getElementById('adminNav');
    if (nav) nav.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-section]'); if (!btn) return;
      const sec = btn.getAttribute('data-section'); setSidebar(false);
      if (sec === 'add-model') { state.section = 'models'; draw(); openModelForm(null); return; }
      state.section = sec; draw(); window.scrollTo({ top: 0, behavior: 'auto' });
    });
    if (menuBtn) menuBtn.addEventListener('click', () => setSidebar(!sidebar.classList.contains('is-open')));
    if (sidebarBackdrop) sidebarBackdrop.addEventListener('click', () => setSidebar(false));
    const refreshBtn = document.querySelector('[data-refresh-admin]');
    if (refreshBtn) refreshBtn.addEventListener('click', async () => { await Store.init(); draw(); NX.toast('Data reloaded from this browser'); });
    document.addEventListener('click', (event) => { if (event.target.closest('[data-theme-toggle]')) Store.toggleTheme(); });
    window.addEventListener('nexora:theme', setThemeIcon);

    root.addEventListener('input', (event) => {
      const target = event.target;
      if (target.matches('[data-admin-search]')) {
        const sec = target.getAttribute('data-admin-search');
        if (state[sec]) { state[sec].q = target.value; redrawKeepFocus(target.id); }
      }
    });

    root.addEventListener('change', async (event) => {
      const target = event.target;
      try {
        if (target.matches('[data-admin-filter]')) {
          const parts = target.getAttribute('data-admin-filter').split('.');
          if (state[parts[0]]) { state[parts[0]][parts[1]] = target.value; draw(); }
          return;
        }
        if (target.matches('[data-request-status]')) {
          const status = target.value; const id = target.getAttribute('data-id');
          await Store.update('requests', id, { status: status });
          NX.toast('Request marked as ' + status); updateCounts();
          if (state.requests.status !== 'all') draw();
          return;
        }
        if (target.matches('[data-import-input]')) { await importData(target); return; }
      } catch (error) { NX.toast(error.message); if (target.matches('[data-request-status]')) draw(); }
    });

    root.addEventListener('submit', async (event) => {
      const form = event.target;
      if (form.id !== 'settingsForm') return;
      event.preventDefault();
      if (!form.reportValidity()) return;
      const f = new FormData(form);
      try {
        await Store.updateSettings({
          siteName: clean(f.get('siteName')), tagline: clean(f.get('tagline')), description: clean(f.get('description')),
          contactEmail: clean(f.get('contactEmail')), replyNote: clean(f.get('replyNote')), newsletterTitle: clean(f.get('newsletterTitle')),
          newsletterText: clean(f.get('newsletterText')), announcement: clean(f.get('announcement')), announcementLink: clean(f.get('announcementLink')),
          defaultTheme: clean(f.get('defaultTheme')) === 'dark' ? 'dark' : 'light'
        });
        NX.toast('Website settings saved'); draw();
      } catch (error) { NX.toast('Could not save settings: ' + error.message); }
    });

    root.addEventListener('click', async (event) => {
      try {
        const goto = event.target.closest('[data-goto]');
        if (goto) { state.section = goto.getAttribute('data-goto'); draw(); window.scrollTo({ top: 0, behavior: 'auto' }); return; }
        const el = event.target.closest('[data-act]'); if (!el) return;
        const act = el.getAttribute('data-act'); const id = el.getAttribute('data-id'); const d = Store.snapshot();
        if (act === 'new-model') { state.section = 'models'; setActiveNav(); openModelForm(null); return; }
        if (act === 'edit-model') { const m = d.models.find((x) => x.id === id); if (m) openModelForm(m); return; }
        if (act === 'preview-model') { const m = d.models.find((x) => x.id === id); if (m) openPreview(m.name + ' — model preview', previewModel(m, false), 'Saved record preview. This checks the content structure, not the final public page layout.'); return; }
        if (act === 'delete-model') { const m = d.models.find((x) => x.id === id); if (m) await removeRecord('models', id, { title: 'Delete ' + m.name + '?', message: 'This removes ' + m.name + ' from the catalog in this browser. Related links on experiments, compare pages and saved lists will stop resolving. Reset demo content in Settings to restore the original catalog.', confirmLabel: 'Delete model', toast: 'Model deleted' }); return; }

        if (act === 'new-category') { openCategoryForm(null); return; }
        if (act === 'edit-category') { const c = d.categories.find((x) => x.id === id); if (c) openCategoryForm(c); return; }
        if (act === 'delete-category') { const c = d.categories.find((x) => x.id === id); if (c) { const used = d.models.filter((m) => m.category === id).length; await removeRecord('categories', id, { title: 'Delete ' + c.name + '?', message: used ? used + ' model' + (used === 1 ? ' uses' : 's use') + ' this category. Move those models to another category first, or the delete will be blocked.' : 'This removes the empty category from the directory filters and homepage.', confirmLabel: 'Delete category', toast: 'Category deleted' }); } return; }

        if (act === 'new-experiment') { state.section = 'experiments'; setActiveNav(); openExperimentForm(null); return; }
        if (act === 'edit-experiment') { const x = d.experiments.find((z) => z.id === id); if (x) openExperimentForm(x); return; }
        if (act === 'preview-experiment') { const x = d.experiments.find((z) => z.id === id); if (x) openPreview(x.title + ' — experiment preview', previewExperiment(x, false), 'Saved record preview of the experiment content.'); return; }
        if (act === 'delete-experiment') { const x = d.experiments.find((z) => z.id === id); if (x) await removeRecord('experiments', id, { title: 'Delete experiment?', message: 'This removes “' + x.title + '” from the public experiments gallery in this browser. Reset demo content in Settings to restore it.', confirmLabel: 'Delete experiment', toast: 'Experiment deleted' }); return; }

        if (act === 'new-service') { state.section = 'services'; setActiveNav(); openServiceForm(null); return; }
        if (act === 'edit-service') { const s = d.services.find((z) => z.id === id); if (s) openServiceForm(s); return; }
        if (act === 'preview-service') { const s = d.services.find((z) => z.id === id); if (s) openPreview(s.name + ' — service preview', previewService(s, false), 'Saved record preview of this service card and deliverables.'); return; }
        if (act === 'delete-service') { const s = d.services.find((z) => z.id === id); if (s) await removeRecord('services', id, { title: 'Delete ' + s.name + '?', message: 'This removes the service from the services page and homepage. Existing customer requests that mention it are kept for your records.', confirmLabel: 'Delete service', toast: 'Service deleted' }); return; }

        if (act === 'new-article') { state.section = 'articles'; setActiveNav(); openArticleForm(null); return; }
        if (act === 'edit-article') { const a = d.articles.find((z) => z.id === id); if (a) openArticleForm(a); return; }
        if (act === 'preview-article') { const a = d.articles.find((z) => z.id === id); if (a) openPreview(a.title + ' — article preview', previewArticle(a, false), 'Saved record preview of the rendered article body and metadata.'); return; }
        if (act === 'delete-article') { const a = d.articles.find((z) => z.id === id); if (a) await removeRecord('articles', id, { title: 'Delete article?', message: 'This removes “' + a.title + '” from the Resources library in this browser. Its URL will show the 404 page.', confirmLabel: 'Delete article', toast: 'Article deleted' }); return; }

        if (act === 'view-request') { const r = d.requests.find((z) => z.id === id); if (r) openRequestDialog(r); return; }
        if (act === 'delete-request') { const r = d.requests.find((z) => z.id === id); if (r) await removeRecord('requests', id, { title: 'Delete request ' + r.id + '?', message: 'This removes the request from the prototype inbox in this browser. It does not affect any email, because no email was sent.', confirmLabel: 'Delete request', toast: 'Request deleted' }); return; }

        if (act === 'export-data') { await exportData(); return; }
        if (act === 'reset-data') { await resetData(); return; }
      } catch (error) { NX.toast('Action failed: ' + (error && error.message ? error.message : 'unknown error')); }
    });
  }

  async function init() {
    // Fill static icons from the shared icon set.
    document.querySelectorAll('.anb-icon[data-icon]').forEach((el) => { el.innerHTML = ic(el.getAttribute('data-icon')); });
    if (menuBtn) menuBtn.innerHTML = ic('menu');
    const refreshBtn = document.querySelector('[data-refresh-admin]'); if (refreshBtn) refreshBtn.innerHTML = ic('refresh') + '<span>Reload data</span>';
    try {
      await Store.init();
      setThemeIcon();
      bindEvents();
      draw();
    } catch (error) {
      console.error(error);
      root.classList.remove('page-loading');
      root.innerHTML = '<div class="empty-state"><span class="icon-tile">' + ic('alert') + '</span><h3>Admin could not load</h3><p>Local storage may be blocked in this browser. Try a normal window or reload the page.</p></div>';
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
