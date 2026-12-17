/*
  NEXORA AI — script.js
  Public site behaviour: shared shell, search, theme, favorites and page controllers.
  Data comes from NexoraStore (LocalStorage prototype adapter). No frameworks.
*/
(function () {
  'use strict';

  const Store = window.NexoraStore;
  const NX = window.NX;
  const esc = NX.esc;
  const icon = NX.icon;
  const page = document.body.getAttribute('data-page') || 'home';
  const root = document.getElementById('pageRoot');
  const PAGE_SIZE = 9;

  const URLS = {
    home: '/', models: '/pages/models.html', model: '/pages/model.html',
    experiments: '/pages/experiments.html', experiment: '/pages/experiment.html',
    services: '/pages/services.html', compare: '/pages/compare.html',
    resources: '/pages/resources.html', article: '/pages/article.html',
    about: '/pages/about.html', contact: '/pages/contact.html',
    saved: '/pages/saved.html', privacy: '/pages/privacy.html', studio: '/pages/studio.html', assistant: '/pages/assistant.html', studioAdmin: '/admin/studio.html', admin: '/admin/', notFound: '/pages/404.html'
  };
  const NAV = [
    { label: 'Home', href: URLS.home, page: 'home' },
    { label: 'Explore Models', href: URLS.models, page: 'models' },
    { label: 'Experiments', href: URLS.experiments, page: 'experiments' },
    { label: 'AI Studio', href: URLS.studio, page: 'studio' },
    { label: 'AI Services', href: URLS.services, page: 'services' },
    { label: 'Compare AI', href: URLS.compare, page: 'compare' },
    { label: 'Resources', href: URLS.resources, page: 'resources' },
    { label: 'About', href: URLS.about, page: 'about' },
    { label: 'Contact', href: URLS.contact, page: 'contact' }
  ];
  const PAGE_PARENT = { model: 'models', experiment: 'experiments', article: 'resources', assistant: 'studio' };

  const modelUrl = (id) => URLS.model + '?id=' + encodeURIComponent(id);
  const experimentUrl = (id) => URLS.experiment + '?id=' + encodeURIComponent(id);
  const articleUrl = (slug) => URLS.article + '?slug=' + encodeURIComponent(slug);
  const byDateDesc = (a, b) => String(b.date || b.added || '').localeCompare(String(a.date || a.added || ''));
  // Neutral ordering: featured items first, otherwise the catalog's own order.
  // No popularity score or rating is stored or displayed.
  const byPopular = (a, b) => Number(!!b.featured) - Number(!!a.featured);
  const isAr = () => !!(window.NXI18n && window.NXI18n.isAr);

  function data() { return Store.snapshot(); }
  function findModel(id) { return data().models.find((m) => m.id === id); }
  function modelName(id) { const m = findModel(id); return m ? m.name : id; }
  function toolTags(ids) {
    return (ids || []).map((id) => {
      const m = findModel(id);
      return m ? '<a class="tag" href="' + modelUrl(m.id) + '">' + esc(m.name) + '</a>' : '<span class="tag">' + esc(id) + '</span>';
    }).join('');
  }
  function updateMeta(title, description) {
    if (window.NXI18n && window.NXI18n.isAr) { title = window.NXI18n.tr(title); if (description) description = window.NXI18n.tr(description); }
    document.title = title;
    const set = (selector, attr, value) => { const el = document.querySelector(selector); if (el) el.setAttribute(attr, value); };
    if (description) set('meta[name="description"]', 'content', description);
    set('meta[property="og:title"]', 'content', title);
    if (description) set('meta[property="og:description"]', 'content', description);
  }
  function safeCompareLink(id) {
    const others = data().models.filter((m) => m.id !== id).sort(byPopular);
    return URLS.compare + '?a=' + encodeURIComponent(id) + '&b=' + encodeURIComponent(others[0] ? others[0].id : '');
  }

  /* ====================================================================== */
  /* Shared shell                                                           */
  /* ====================================================================== */
  function isActive(item) {
    return page === item.page || PAGE_PARENT[page] === item.page;
  }

  function headerHtml(settings) {
    const links = NAV.map((item) => '<a href="' + item.href + '"' + (isActive(item) ? ' aria-current="page"' : '') + '>' + item.label + '</a>').join('');
    const mobileLinks = NAV.map((item) => '<a href="' + item.href + '"' + (isActive(item) ? ' aria-current="page"' : '') + '>' + item.label + icon('arrow-up-right', 'icon icon-sm') + '</a>').join('');
    const announce = settings.announcement
      ? '<div class="announce" role="region" aria-label="Announcement">' + esc(settings.announcement) + (settings.announcementLink ? ' <a href="' + esc(settings.announcementLink) + '">Learn more</a>' : '') + '</div>'
      : '';
    return announce +
      '<header class="site-header">' +
        '<div class="container header-inner">' +
          '<a class="brand" href="/" aria-label="NEXORA AI home">' + NX.logoMark() + '<span class="brand-word">NEXORA <em>AI</em></span></a>' +
          '<nav class="main-nav" aria-label="Primary">' + links + '</nav>' +
          '<div class="header-actions">' +
            '<button type="button" class="lang-switch" data-lang-switch aria-label="' + (isAr() ? 'Switch to English' : 'Switch to Arabic') + '" title="' + (isAr() ? 'Switch to English' : 'Switch to Arabic') + '">' + (isAr() ? 'EN' : 'AR') + '</button>' +
            '<button type="button" class="icon-btn" data-search-open aria-label="Search the site">' + icon('search') + '</button>' +
            '<button type="button" class="icon-btn" data-theme-toggle aria-label="Switch colour theme">' + icon('moon') + '</button>' +
            '<a class="btn btn-primary btn-sm header-cta" href="' + URLS.services + '#request">Request a service</a>' +
            '<button type="button" class="icon-btn menu-toggle" data-menu-open aria-label="Open menu" aria-expanded="false" aria-controls="mobileNav">' + icon('menu') + '</button>' +
          '</div>' +
        '</div>' +
      '</header>' +
      '<div class="mobile-nav" id="mobileNav" hidden>' +
        '<div class="mobile-nav-backdrop" data-menu-close></div>' +
        '<div class="mobile-panel" role="dialog" aria-modal="true" aria-label="Site menu">' +
          '<div class="mobile-panel-head">' +
            '<a class="brand" href="/" aria-label="NEXORA AI home">' + NX.logoMark() + '<span class="brand-word">NEXORA <em>AI</em></span></a>' +
            '<button type="button" class="icon-btn" data-menu-close aria-label="Close menu">' + icon('x') + '</button>' +
          '</div>' +
          '<nav aria-label="Mobile">' + mobileLinks + '</nav>' +
          '<a class="btn btn-primary btn-block" href="' + URLS.services + '#request">Request a service</a>' +
          '<button type="button" class="btn btn-secondary btn-block" data-search-open>' + icon('search', 'icon icon-sm') + ' Search models, guides and more</button>' +
          '<button type="button" class="btn btn-secondary btn-block" data-lang-switch>' + (isAr() ? 'English' : 'العربية') + '</button>' +
          '<p class="small muted">' + esc(settings.tagline) + '</p>' +
        '</div>' +
      '</div>';
  }

  function footerHtml(settings) {
    const year = new Date().getFullYear();
    const cols = [
      { title: 'Explore', links: [['Explore Models', URLS.models], ['Experiments', URLS.experiments], ['AI Studio', URLS.studio], ['Compare AI', URLS.compare], ['Saved Models', URLS.saved]] },
      { title: 'Services', links: [['AI Image Creation', URLS.services + '#ai-image-creation'], ['AI Video Advertising', URLS.services + '#ai-video-advertising'], ['Website Development', URLS.services + '#ai-website-development'], ['All services', URLS.services]] },
      { title: 'Company', links: [['About NEXORA AI', URLS.about], ['Privacy Policy', URLS.privacy], ['Contact', URLS.contact], ['Studio Admin', URLS.studioAdmin], ['Admin prototype', URLS.admin]] }
    ];
    const colHtml = cols.map((col) =>
      '<div class="footer-col"><h4>' + col.title + '</h4>' +
      col.links.map((l) => '<a href="' + l[1] + '">' + l[0] + '</a><br>').join('') +
      '</div>'
    ).join('');
    return '<footer class="site-footer">' +
      '<div class="container">' +
        '<div class="footer-grid">' +
          '<div class="footer-brand">' +
            '<a class="brand" href="/" aria-label="NEXORA AI home">' + NX.logoMark() + '<span class="brand-word">NEXORA <em>AI</em></span></a>' +
            '<p>A clear, independent guide to artificial intelligence tools, practical experiments and hands-on help for real work.</p>' +
            '<div class="footer-tagline">Discover. Experiment. Create.</div>' +
          '</div>' + colHtml +
        '</div>' +
        '<div class="footer-bottom">' +
          '<span>© ' + year + ' NEXORA AI. Product names and links belong to their owners. Confirm pricing with each provider.</span>' +
          '<span><a href="' + URLS.about + '#how-we-label">How we label content</a> · <a href="' + URLS.privacy + '">Privacy Policy</a> · Prototype data stays in this browser</span>' +
        '</div>' +
      '</div>' +
    '</footer>';
  }

  function searchModalHtml() {
    return '<div class="search-modal" id="searchModal" role="dialog" aria-modal="true" aria-labelledby="searchTitle" hidden>' +
      '<div class="modal-backdrop" data-search-close></div>' +
      '<div class="search-panel">' +
        '<div class="search-bar">' + icon('search') +
          '<label class="sr-only" id="searchTitle" for="globalSearchInput">Search NEXORA AI</label>' +
          '<input id="globalSearchInput" type="search" placeholder="Search models, experiments, guides, services…" autocomplete="off" spellcheck="false">' +
          '<span class="search-kbd">Esc</span>' +
          '<button type="button" class="icon-btn" data-search-close aria-label="Close search">' + icon('x') + '</button>' +
        '</div>' +
        '<div class="search-body" id="searchResults" role="listbox" aria-label="Search results"></div>' +
        '<div class="search-foot"><span>↑ ↓ to move · Enter to open</span><span>Ctrl / ⌘ + K</span></div>' +
      '</div>' +
    '</div>';
  }

  function injectShell() {
    const settings = Store.settings();
    const headerMount = document.getElementById('siteHeader');
    const footerMount = document.getElementById('siteFooter');
    if (headerMount) headerMount.innerHTML = headerHtml(settings);
    else document.body.insertAdjacentHTML('afterbegin', headerHtml(settings));
    if (footerMount) footerMount.innerHTML = footerHtml(settings);
    else document.body.insertAdjacentHTML('beforeend', footerHtml(settings));
    if (!document.getElementById('searchModal')) document.body.insertAdjacentHTML('beforeend', searchModalHtml());
    if (!document.getElementById('toastStack')) document.body.insertAdjacentHTML('beforeend', '<div class="toast-stack" id="toastStack" aria-live="polite"></div>');
  }

  let lastFocus = null;
  let searchActiveIndex = -1;
  let searchCurrentResults = [];

  function setThemeIcons() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.innerHTML = icon(isDark ? 'sun' : 'moon');
      btn.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
      btn.setAttribute('title', isDark ? 'Light theme' : 'Dark theme');
    });
  }

  function lockScroll() {
    const searchOpen = !document.getElementById('searchModal').hidden;
    const menuOpen = !document.getElementById('mobileNav').hidden;
    document.body.classList.toggle('no-scroll', searchOpen || menuOpen);
  }

  /* ------------------------------ mobile menu ------------------------------ */
  function openMenu() {
    const panel = document.getElementById('mobileNav');
    const trigger = document.querySelector('[data-menu-open]');
    if (!panel || !panel.hidden) return;
    lastFocus = document.activeElement;
    panel.hidden = false;
    if (trigger) trigger.setAttribute('aria-expanded', 'true');
    lockScroll();
    const closeBtn = panel.querySelector('[data-menu-close].icon-btn');
    if (closeBtn) closeBtn.focus();
  }
  function closeMenu(restore) {
    const panel = document.getElementById('mobileNav');
    const trigger = document.querySelector('[data-menu-open]');
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
    lockScroll();
    if (restore !== false && lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  /* ------------------------------- site search ------------------------------ */
  function searchCorpus() {
    const d = data();
    const items = [];
    d.models.forEach((m) => items.push({
      kind: 'Model', href: modelUrl(m.id), title: m.name,
      sub: m.provider + ' · ' + NX.categoryLabel(m.category) + ' · ' + m.pricing,
      text: [m.name, m.provider, NX.categoryLabel(m.category), m.tagline, m.description, (m.features || []).join(' ')].join(' ').toLowerCase(),
      artModel: m
    }));
    d.experiments.forEach((e) => items.push({
      kind: 'Experiment', href: experimentUrl(e.id), title: e.title, sub: e.category + ' · recorded demo', icon: 'play',
      text: [e.title, e.category, e.excerpt, e.description, (e.tools || []).map(modelName).join(' ')].join(' ').toLowerCase()
    }));
    d.articles.forEach((a) => items.push({
      kind: 'Article', href: articleUrl(a.slug), title: a.title, sub: a.category + ' · ' + NX.formatDate(a.date), icon: 'book',
      text: [a.title, a.category, a.excerpt, a.body].join(' ').toLowerCase()
    }));
    d.services.forEach((s) => items.push({
      kind: 'Service', href: URLS.services + '#' + s.id, title: s.name, sub: 'From $' + Number(s.startingPrice).toLocaleString('en-US') + ' · ' + s.timeline, icon: s.icon || 'sparkles',
      text: [s.name, s.short, s.description, (s.deliverables || []).join(' ')].join(' ').toLowerCase()
    }));
    [
      ['Home', URLS.home, 'Discover the Future of AI'], ['Explore AI Models', URLS.models, 'Directory of AI tools'],
      ['Experiments', URLS.experiments, 'Recorded AI demonstrations'], ['AI Services', URLS.services, 'Image, video, design, web, content and automation'],
      ['Compare AI', URLS.compare, 'Side-by-side model comparison'], ['Resources', URLS.resources, 'Articles, tutorials and guides'],
      ['About NEXORA AI', URLS.about, 'Our mission and how we label content'], ['Contact', URLS.contact, 'Request a service or ask a question'],
      ['Saved Models', URLS.saved, 'Your favorites and recently viewed models']
    ].forEach((p) => items.push({ kind: 'Page', href: p[1], title: p[0], sub: p[2], icon: 'layout', text: (p[0] + ' ' + p[2]).toLowerCase() }));
    return items;
  }

  function renderSearchResults(query) {
    const wrap = document.getElementById('searchResults');
    const input = document.getElementById('globalSearchInput');
    if (!wrap || !input) return;
    const q = String(query || '').trim().toLowerCase();
    searchActiveIndex = -1;
    if (!q) {
      const suggestions = ['video', 'image', 'voice', 'coding', 'compare', 'beginner'];
      wrap.innerHTML = '<div class="search-empty" style="text-align:left;padding:14px 12px 6px">' +
        '<p class="strong" style="margin-bottom:6px">Search the NEXORA AI library</p>' +
        '<p class="small muted" style="margin-bottom:14px">Try a task, a tool name or a category.</p>' +
        '<div class="tag-row">' + suggestions.map((s) => '<button type="button" class="filter-chip" data-search-suggest="' + s + '">' + s + '</button>').join('') + '</div>' +
        '<div style="margin-top:20px" class="search-group-title" style="padding-left:0">Quick links</div>' +
        '<a class="search-result" href="' + URLS.models + '">' + thumbHtml({ icon: 'grid' }) + '<span class="sr-main"><span class="sr-title">Explore AI Models</span><span class="sr-sub">' + data().models.length + ' tools across ' + data().categories.length + ' categories</span></span>' + icon('arrow-right', 'icon icon-sm') + '</a>' +
        '<a class="search-result" href="' + URLS.compare + '">' + thumbHtml({ icon: 'layers' }) + '<span class="sr-main"><span class="sr-title">Compare AI</span><span class="sr-sub">Put two or three tools side by side</span></span>' + icon('arrow-right', 'icon icon-sm') + '</a>' +
        '<a class="search-result" href="' + URLS.experiments + '">' + thumbHtml({ icon: 'play' }) + '<span class="sr-main"><span class="sr-title">Experiments</span><span class="sr-sub">Recorded demonstrations with steps</span></span>' + icon('arrow-right', 'icon icon-sm') + '</a>' +
      '</div>';
      searchCurrentResults = [];
      return;
    }
    const terms = q.split(/\s+/).filter(Boolean);
    const matches = searchCorpus().filter((item) => terms.every((t) => item.text.indexOf(t) !== -1));
    matches.sort((a, b) => {
      const aTitle = a.title.toLowerCase().indexOf(q) === 0 ? 0 : (a.title.toLowerCase().indexOf(q) !== -1 ? 1 : 2);
      const bTitle = b.title.toLowerCase().indexOf(q) === 0 ? 0 : (b.title.toLowerCase().indexOf(q) !== -1 ? 1 : 2);
      return aTitle - bTitle;
    });
    const groups = ['Model', 'Experiment', 'Article', 'Service', 'Page'];
    let html = '';
    let index = 0;
    searchCurrentResults = [];
    groups.forEach((group) => {
      const items = matches.filter((m) => m.kind === group).slice(0, group === 'Model' ? 5 : 3);
      if (!items.length) return;
      html += '<div class="search-group-title">' + group + (group === 'Page' ? '' : 's') + '</div>';
      items.forEach((item) => {
        searchCurrentResults.push(item);
        html += '<a class="search-result" role="option" aria-selected="false" data-search-index="' + index + '" href="' + item.href + '">' +
          thumbHtml(item) + '<span class="sr-main"><span class="sr-title">' + esc(item.title) + '</span><span class="sr-sub">' + esc(item.sub) + '</span></span>' +
          '<span class="sr-kind">' + esc(item.kind) + '</span></a>';
        index += 1;
      });
    });
    if (!html) {
      html = '<div class="search-empty"><div class="icon-tile mx-auto" style="margin-bottom:10px">' + icon('search') + '</div><p class="strong">No matches for “' + esc(query.trim()) + '”</p><p class="small" style="margin-top:4px">Try a shorter phrase or one of these:</p><div class="tag-row" style="justify-content:center;margin-top:12px">' + ['image', 'video', 'writing', 'automation'].map((s) => '<button type="button" class="filter-chip" data-search-suggest="' + s + '">' + s + '</button>').join('') + '</div></div>';
    }
    wrap.innerHTML = html;
  }
  function thumbHtml(item) {
    if (item.artModel) return '<span class="sr-thumb">' + NX.modelArt(item.artModel) + '</span>';
    return '<span class="sr-thumb">' + icon(item.icon || 'file') + '</span>';
  }
  function highlightSearch(index) {
    const nodes = document.querySelectorAll('#searchResults .search-result');
    if (!nodes.length) return;
    if (index < 0) index = nodes.length - 1;
    if (index >= nodes.length) index = 0;
    searchActiveIndex = index;
    nodes.forEach((node, i) => {
      const on = i === index;
      node.classList.toggle('is-active', on);
      node.setAttribute('aria-selected', on ? 'true' : 'false');
      node.style.background = on ? 'var(--surface-2)' : '';
      if (on) node.scrollIntoView({ block: 'nearest' });
    });
  }
  function openSearch() {
    const modal = document.getElementById('searchModal');
    if (!modal || !modal.hidden) return;
    lastFocus = document.activeElement;
    modal.hidden = false;
    lockScroll();
    const input = document.getElementById('globalSearchInput');
    renderSearchResults(input.value);
    window.setTimeout(() => { input.focus(); input.select(); }, 30);
  }
  function closeSearch(restore) {
    const modal = document.getElementById('searchModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    lockScroll();
    if (restore !== false && lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus();
  }

  function initShell() {
    const header = document.getElementById('siteHeader');
    if (header) {
      header.addEventListener('click', (event) => {
        const open = event.target.closest('[data-menu-open]');
        if (open) { openMenu(); return; }
        const search = event.target.closest('[data-search-open]');
        if (search) { closeMenu(false); openSearch(); }
      });
    }
    const mobile = document.getElementById('mobileNav');
    if (mobile) mobile.addEventListener('click', (event) => { if (event.target.closest('[data-menu-close]')) closeMenu(true); });

    const modal = document.getElementById('searchModal');
    if (modal) {
      modal.addEventListener('click', (event) => {
        if (event.target.closest('[data-search-close]')) closeSearch(true);
        const suggest = event.target.closest('[data-search-suggest]');
        if (suggest) {
          const input = document.getElementById('globalSearchInput');
          input.value = window.NXI18n ? window.NXI18n.tr(suggest.getAttribute('data-search-suggest')) : suggest.getAttribute('data-search-suggest');
          renderSearchResults(input.value);
          input.focus();
        }
        const result = event.target.closest('.search-result');
        if (result) closeSearch(false);
      });
      const input = document.getElementById('globalSearchInput');
      input.addEventListener('input', () => renderSearchResults(input.value));
      input.addEventListener('keydown', (event) => {
        const nodes = document.querySelectorAll('#searchResults .search-result');
        if (event.key === 'ArrowDown') { event.preventDefault(); highlightSearch(searchActiveIndex + 1); }
        else if (event.key === 'ArrowUp') { event.preventDefault(); highlightSearch(searchActiveIndex - 1); }
        else if (event.key === 'Enter') {
          const target = nodes[searchActiveIndex] || nodes[0];
          if (target) { event.preventDefault(); closeSearch(false); window.location.href = target.getAttribute('href'); }
        }
      });
    }

    document.addEventListener('click', (event) => {
      const toggle = event.target.closest('[data-theme-toggle]');
      if (toggle) { Store.toggleTheme(); }
    });
    window.addEventListener('nexora:theme', setThemeIcons);
    setThemeIcons();

    document.addEventListener('keydown', (event) => {
      const searchModal = document.getElementById('searchModal');
      const menu = document.getElementById('mobileNav');
      const isTyping = /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement && document.activeElement.tagName) || (document.activeElement && document.activeElement.isContentEditable);
      if (event.key === 'Escape') {
        if (searchModal && !searchModal.hidden) { event.preventDefault(); closeSearch(true); return; }
        if (menu && !menu.hidden) { event.preventDefault(); closeMenu(true); return; }
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault(); closeMenu(false); openSearch(); return;
      }
      if (event.key === '/' && !isTyping && (!searchModal || searchModal.hidden) && (menu && menu.hidden)) {
        event.preventDefault(); openSearch();
      }
      if (event.key === 'Tab') {
        const activeDialog = (searchModal && !searchModal.hidden) ? searchModal.querySelector('.search-panel') : ((menu && !menu.hidden) ? menu.querySelector('.mobile-panel') : null);
        if (!activeDialog) return;
        const focusables = Array.from(activeDialog.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')).filter((el) => el.offsetParent !== null);
        if (!focusables.length) return;
        const first = focusables[0]; const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
      }
    });

    // Favorites (global)
    window.addEventListener('nexora:favorites', syncFavoriteButtons);
    document.addEventListener('click', (event) => {
      const btn = event.target.closest('[data-fav]');
      if (!btn) return;
      event.preventDefault(); event.stopPropagation();
      const id = btn.getAttribute('data-fav');
      const added = Store.toggleFavorite(id);
      syncFavoriteButtons();
      NX.toast(added ? 'Saved to your favorites' : 'Removed from favorites');
    });

    // Newsletter (prototype: local only, never claims delivery)
    document.addEventListener('submit', (event) => {
      const form = event.target.closest('[data-newsletter]');
      if (!form) return;
      event.preventDefault();
      const input = form.querySelector('input[type="email"]');
      const msg = form.querySelector('.form-msg');
      const value = (input.value || '').trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value)) {
        msg.textContent = 'Enter a valid email address, for example name@company.com.';
        msg.classList.add('error'); input.setAttribute('aria-invalid', 'true'); input.focus(); return;
      }
      input.removeAttribute('aria-invalid'); msg.classList.remove('error');
      Store.saveNewsletter(value);
      msg.textContent = 'Saved on this device. No email was sent — this prototype has no mailing service connected.';
      input.value = '';
    });
  }

  function syncFavoriteButtons() {
    document.querySelectorAll('[data-fav]').forEach((btn) => {
      const id = btn.getAttribute('data-fav');
      const on = Store.isFavorite(id);
      const name = btn.getAttribute('data-fav-name') || 'model';
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      btn.setAttribute('aria-label', (on ? 'Remove ' : 'Save ') + name + (on ? ' from' : ' to') + ' favorites');
      const title = btn.querySelector('.save-label');
      if (title) title.textContent = on ? 'Saved' : 'Save';
    });
  }

  /* ====================================================================== */
  /* Reusable cards                                                         */
  /* ====================================================================== */
  function modelCard(m) {
    const fav = Store.isFavorite(m.id);
    return '<article class="model-card reveal">' +
      NX.modelArt(m) +
      '<button type="button" class="fav-btn icon-btn' + (fav ? ' is-active' : '') + '" data-fav="' + esc(m.id) + '" data-fav-name="' + esc(m.name) + '" aria-pressed="' + fav + '" aria-label="' + (fav ? 'Remove ' + esc(m.name) + ' from favorites' : 'Save ' + esc(m.name) + ' to favorites') + '">' + icon('heart') + '</button>' +
      '<div class="model-card-body">' +
        '<div class="model-card-top"><span class="model-card-cat">' + esc(NX.categoryLabel(m.category)) + '</span>' + NX.priceBadge(m.pricing) + '</div>' +
        '<h3><a href="' + modelUrl(m.id) + '">' + esc(m.name) + '</a></h3>' +
        '<div class="model-card-provider">' + esc(m.provider) + '</div>' +
        '<p class="model-card-desc">' + esc(m.tagline) + '</p>' +
        '<div class="model-card-foot">' +
          '<a class="official-link" href="' + esc(m.website) + '" target="_blank" rel="noopener noreferrer">' + icon('external', 'icon icon-sm') + ' Official site</a>' +
          '<a class="view-link" href="' + modelUrl(m.id) + '">View details' + icon('arrow-right', 'icon icon-sm') + '</a>' +
        '</div>' +
      '</div>' +
    '</article>';
  }

  function expCard(e, index) {
    return '<article class="exp-card reveal' + (index ? ' reveal-delay-' + Math.min(index, 3) : '') + '">' +
      '<div class="exp-cover">' +
        '<img src="' + esc(e.cover) + '" alt="' + esc(e.title) + ' demonstration cover" loading="lazy" width="1184" height="888">' +
        '<span class="badge rec-badge">' + icon('play', 'icon icon-sm') + ' Recorded demo</span>' +
      '</div>' +
      '<div class="exp-card-body">' +
        '<div class="exp-meta"><span class="exp-cat">' + esc(e.category) + '</span><span>·</span><span>' + esc(e.level) + '</span><span>·</span><span>' + esc(e.duration) + '</span></div>' +
        '<h3><a href="' + experimentUrl(e.id) + '">' + esc(e.title) + '</a></h3>' +
        '<p>' + esc(e.excerpt) + '</p>' +
        '<div class="exp-foot"><span>' + esc((e.tools || []).length) + ' tools used</span><span class="link-arrow">View experiment' + icon('arrow-right', 'icon icon-sm') + '</span></div>' +
      '</div>' +
    '</article>';
  }

  function articleCard(a, index, opts) {
    const options = opts || {};
    return '<article class="article-card reveal' + (index ? ' reveal-delay-' + Math.min(index, 3) : '') + '">' +
      '<div class="article-cover">' +
        '<img src="' + esc(a.cover) + '" alt="' + esc('Cover illustration for ' + a.title) + '" loading="lazy" width="1184" height="888">' +
        '<span class="badge' + (a.featured && options.markFeatured ? ' featured-badge' : '') + '">' + esc(a.category) + '</span>' +
      '</div>' +
      '<div class="article-meta"><span>' + esc(NX.formatDate(a.date)) + '</span><span class="sep"></span><span>' + esc(a.readTime) + ' read</span>' + (options.hideAuthor ? '' : '<span class="sep"></span><span>' + esc(a.author) + '</span>') + '</div>' +
      '<h3><a href="' + articleUrl(a.slug) + '">' + esc(a.title) + '</a></h3>' +
      '<p>' + esc(a.excerpt) + '</p>' +
      '<span class="read-more">Read article' + icon('arrow-right', 'icon icon-sm') + '</span>' +
    '</article>';
  }

  function serviceCard(s, index, opts) {
    const options = opts || {};
    const deliverables = (s.deliverables || []).slice(0, options.limit || 4).map((d) => '<li>' + icon('check', 'icon icon-sm') + '<span>' + esc(d) + '</span></li>').join('');
    return '<article class="service-card reveal' + (index ? ' reveal-delay-' + Math.min(index, 3) : '') + '" id="' + esc(s.id) + '">' +
      '<div class="service-top">' +
        '<span class="icon-tile lime">' + icon(s.icon || 'sparkles') + '</span>' +
        '<span class="service-num">' + String(index + 1).padStart(2, '0') + '</span>' +
      '</div>' +
      '<div><h3>' + esc(s.name) + '</h3></div>' +
      '<p>' + esc(options.full ? s.description : s.short) + '</p>' +
      (deliverables ? '<ul class="deliverable-list">' + deliverables + '</ul>' : '') +
      '<div class="service-foot">' +
        '<div class="service-price"><span>Starting price (USD)</span>' + (Number(s.startingPrice) > 0 ? 'From $' + Number(s.startingPrice).toLocaleString('en-US') : 'On request') + '</div>' +
        '<a class="btn btn-primary btn-sm" href="' + URLS.contact + '?service=' + encodeURIComponent(s.id) + '#request">Request service' + icon('arrow-right', 'icon icon-sm') + '</a>' +
      '</div>' +
    '</article>';
  }

  function sectionHead(eyebrow, title, lead, linkLabel, linkHref) {
    return '<div class="section-head reveal"><div>' +
      '<span class="eyebrow">' + esc(eyebrow) + '</span>' +
      '<h2>' + title + '</h2>' +
      (lead ? '<p class="lead">' + esc(lead) + '</p>' : '') +
      '</div>' +
      (linkLabel ? '<a class="link-arrow" href="' + linkHref + '">' + esc(linkLabel) + icon('arrow-right', 'icon icon-sm') + '</a>' : '') +
    '</div>';
  }

  function newsletterHtml(settings) {
    return '<section class="section" aria-labelledby="newsletterTitle"><div class="container">' +
      '<div class="newsletter reveal">' +
        '<div>' +
          '<span class="eyebrow">Newsletter</span>' +
          '<h2 id="newsletterTitle">' + esc(settings.newsletterTitle || 'The NEXORA Brief') + '</h2>' +
          '<p>' + esc(settings.newsletterText || '') + '</p>' +
        '</div>' +
        '<form class="newsletter-form" data-newsletter novalidate>' +
          '<div class="newsletter-row">' +
            '<label class="sr-only" for="newsletterEmail">Email address</label>' +
            '<input id="newsletterEmail" type="email" name="email" placeholder="you@company.com" autocomplete="email" aria-describedby="newsletterMsg">' +
            '<button class="btn btn-lime" type="submit">Subscribe' + icon('arrow-right', 'icon icon-sm') + '</button>' +
          '</div>' +
          '<div class="form-msg" id="newsletterMsg" role="status" aria-live="polite"></div>' +
          '<p class="newsletter-note">Prototype notice: this form stores your email in this browser only. No email is sent until a mailing service is connected.</p>' +
        '</form>' +
      '</div>' +
    '</div></section>';
  }

  /* ====================================================================== */
  /* Home                                                                   */
  /* ====================================================================== */
  function renderHome() {
    const d = data();
    const settings = d.settings;
    const featured = d.models.filter((m) => m.featured).sort(byPopular);
    d.models.slice().sort(byPopular).forEach((m) => { if (featured.length < 4 && !featured.some((x) => x.id === m.id)) featured.push(m); });
    const picks = d.models.filter((m) => m.pick).sort(byPopular).slice(0, 4);
    const latestExperiments = d.experiments.slice().sort(byDateDesc).slice(0, 3);
    const latestArticles = d.articles.slice().sort(byDateDesc).slice(0, 3);

    const html =
      '<section class="hero">' +
        '<div class="container hero-grid">' +
          '<div class="hero-copy">' +
            '<div class="hero-badge"><span class="pill">New</span><span>AI discovery platform · Catalog checked ' + esc(NX.formatDate(d.verifiedOn)) + '</span></div>' +
            (isAr()
              ? '<h1><span class="line">اكتشف المستقبل</span><span class="line"><span class="mark">الذكاء</span> الاصطناعي.</span></h1>'
              : '<h1><span class="line">Discover the</span><span class="line"><span class="mark">Future</span> of AI.</span></h1>') +
            '<p class="lead">Explore powerful AI models, experiment with emerging technologies, and discover tools that transform the way you create and work.</p>' +
            '<div class="btn-row hero-cta">' +
              '<a class="btn btn-primary btn-lg" href="' + URLS.models + '">Explore AI Models' + icon('arrow-right', 'icon icon-sm') + '</a>' +
              '<a class="btn btn-lime btn-lg" href="' + URLS.studio + '">' + icon('sparkles', 'icon icon-sm') + ' Open AI Studio</a>' +
              '<a class="btn btn-secondary btn-lg" href="' + URLS.experiments + '">Discover Experiments' + icon('play', 'icon icon-sm') + '</a>' +
            '</div>' +
            '<div class="hero-proof">' +
              '<div class="proof-item"><strong>' + d.models.length + '</strong><span>AI tools listed</span></div>' +
              '<div class="proof-item"><strong>' + d.categories.length + '</strong><span>categories</span></div>' +
              '<div class="proof-item"><strong>' + d.experiments.length + '</strong><span>recorded experiments</span></div>' +
            '</div>' +
          '</div>' +
          '<div class="hero-visual">' +
            '<div class="hero-frame">' +
              '<img src="/assets/images/hero-visual.jpg" alt="Abstract editorial sculpture of midnight navy and soft lime ribbons on a warm ivory backdrop" width="1184" height="880" fetchpriority="high">' +
              '<div class="hero-chip chip-top"><span class="icon-tile lime">' + icon('shield') + '</span><div><strong>Official links. Clear labels.</strong><span>Free, Freemium and Paid at a glance</span></div></div>' +
              '<div class="hero-chip chip-bottom"><span class="icon-tile lime">' + icon('play') + '</span><div><strong>See the method, not just the output</strong><span>' + d.experiments.length + ' step-by-step experiments</span></div></div>' +
              '<div class="hero-caption"><span class="dot"></span><span>Discover. Experiment. Create.</span></div>' +
            '</div>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="provider-strip" aria-label="Providers covered">' +
        '<div class="container provider-strip-inner">' +
          '<span class="strip-label">Tools from</span>' +
          '<div class="provider-names">' + ['OpenAI', 'Anthropic', 'Google', 'Adobe', 'Black Forest Labs', 'Runway', 'ElevenLabs', 'Suno', 'GitHub', 'Cursor', 'Notion', 'Meshy'].map((n) => '<span>' + n + '</span>').join('') + '</div>' +
        '</div>' +
      '</section>' +

      '<section class="section" aria-labelledby="featuredTitle">' +
        '<div class="container">' +
          sectionHead('Featured AI models', '<span id="featuredTitle">Start with tools that earn their place.</span>', 'Four models our editors suggest for a first serious test. Each card links to the official site and a sourced review.', 'Explore all ' + d.models.length + ' models', URLS.models) +
          '<div class="model-grid">' + featured.map((m) => modelCard(m)).join('') + '</div>' +
        '</div>' +
      '</section>' +

      '<section class="section section-soft" aria-labelledby="categoriesTitle">' +
        '<div class="container">' +
          sectionHead('Popular categories', '<span id="categoriesTitle">Find the right tool by the job it does.</span>', 'Eight categories, one clear map. Browse by what you need to make or solve.', 'Open the directory', URLS.models) +
          '<div class="category-grid">' + d.categories.map((c, i) => {
            const count = d.models.filter((m) => m.category === c.id).length;
            return '<a class="category-tile reveal' + (i ? ' reveal-delay-' + Math.min(i % 4, 3) : '') + '" href="' + URLS.models + '?category=' + encodeURIComponent(c.id) + '">' +
              '<span class="icon-tile">' + icon(c.icon) + '</span>' +
              '<h3>' + esc(c.name) + '</h3><p>' + esc(c.blurb) + '</p>' +
              '<div class="cat-foot"><span class="cat-count">' + count + ' tool' + (count === 1 ? '' : 's') + '</span><span class="cat-arrow">' + icon('arrow-up-right', 'icon icon-sm') + '</span></div></a>';
          }).join('') + '</div>' +
        '</div>' +
      '</section>' +

      '<section class="section band-dark" aria-labelledby="experimentsTitle">' +
        '<div class="container">' +
          sectionHead('Latest AI experiments', '<span id="experimentsTitle">See the method before you try the tool.</span>', 'Practical demonstrations with the brief, the steps, the tools and an honest note on what is recorded versus live.', 'All experiments', URLS.experiments) +
          '<div class="exp-grid">' + latestExperiments.map((e, i) => expCard(e, i)).join('') + '</div>' +
          '<p class="small reveal" style="margin-top:22px;color:var(--band-muted);display:flex;align-items:center;gap:8px">' + icon('info', 'icon icon-sm') + ' Every experiment on this site is a recorded demonstration. None of them pretends to be a live AI model.</p>' +
        '</div>' +
      '</section>' +

      '<section class="section" aria-labelledby="recommendedTitle">' +
        '<div class="container rec-layout">' +
          '<div class="reveal">' +
            '<span class="eyebrow">Recommended tools</span>' +
            '<h2 id="recommendedTitle">Editor’s picks,<br>matched to a job.</h2>' +
            '<p class="lead" style="margin-top:16px">We do not rank tools by hype. Each pick answers a common starting question, with the trade-offs stated in the review.</p>' +
            '<div class="mt-24"><a class="link-arrow" href="' + URLS.about + '#how-we-label">How we evaluate tools' + icon('arrow-right', 'icon icon-sm') + '</a></div>' +
          '</div>' +
          '<div class="rec-list">' + picks.map((m, i) =>
            '<article class="rec-item reveal' + (i ? ' reveal-delay-' + Math.min(i, 3) : '') + '">' +
              '<span class="rec-num">' + String(i + 1).padStart(2, '0') + '</span>' +
              '<div class="rec-main"><div class="rec-title-line"><h3>' + esc(m.name) + '</h3><span class="badge badge-lime">' + esc(m.pick) + '</span>' + NX.priceBadge(m.pricing) + '</div>' +
              '<p>' + esc(m.tagline) + ' <span class="muted">Best for: ' + esc(m.bestFor) + '</span></p></div>' +
              '<span class="rec-arrow">' + icon('arrow-up-right', 'icon icon-sm') + '</span>' +
              '<a class="rec-link" href="' + modelUrl(m.id) + '" aria-label="Read the ' + esc(m.name) + ' review"></a>' +
            '</article>'
          ).join('') + '</div>' +
        '</div>' +
      '</section>' +

      '<section class="section section-soft" aria-labelledby="servicesTitle">' +
        '<div class="container">' +
          sectionHead('AI services', '<span id="servicesTitle">Turn a tool into an outcome.</span>', 'Practical help from people who use these tools every day. Each service starts with a written scope, a fixed starting price and clear deliverables.', 'See all services', URLS.services) +
          '<div class="service-grid">' + d.services.slice(0, 6).map((s, i) => serviceCard(s, i, { limit: 3 })).join('') + '</div>' +
        '</div>' +
      '</section>' +

      '<section class="section" aria-labelledby="articlesTitle">' +
        '<div class="container">' +
          sectionHead('Latest articles', '<span id="articlesTitle">Guides and analysis for people who ship.</span>', 'Tutorials, comparisons and plain-English explainers from the NEXORA editorial desk.', 'Read all resources', URLS.resources) +
          '<div class="article-grid">' + latestArticles.map((a, i) => articleCard(a, i)).join('') + '</div>' +
        '</div>' +
      '</section>' +

      newsletterHtml(settings);

    root.innerHTML = html;
    updateMeta('NEXORA AI — Discover. Experiment. Create.', 'Explore AI models, hands-on experiments, AI services and practical guides in one place.');
    root.classList.remove('page-loading');
  }

  /* ====================================================================== */
  /* Models directory                                                       */
  /* ====================================================================== */
  function initModels() {
    const params = new URLSearchParams(window.location.search);
    const validCategory = (id) => !id || data().categories.some((c) => c.id === id);
    const state = {
      q: params.get('q') || '',
      category: validCategory(params.get('category')) ? (params.get('category') || 'all') : 'all',
      pricing: ['free', 'freemium', 'paid'].includes(String(params.get('pricing') || '').toLowerCase()) ? String(params.get('pricing')).toLowerCase() : 'all',
      sort: ['popular', 'newest', 'az', 'za'].includes(params.get('sort')) ? params.get('sort') : 'popular',
      saved: params.get('saved') === '1',
      visible: PAGE_SIZE
    };

    function syncUrl() {
      const q = new URLSearchParams();
      if (state.q) q.set('q', state.q);
      if (state.category !== 'all') q.set('category', state.category);
      if (state.pricing !== 'all') q.set('pricing', state.pricing);
      if (state.sort !== 'popular') q.set('sort', state.sort);
      if (state.saved) q.set('saved', '1');
      const query = q.toString();
      window.history.replaceState(null, '', window.location.pathname + (query ? '?' + query : ''));
    }

    function filtered() {
      const d = data();
      const favs = Store.favorites();
      let list = d.models.slice();
      const q = state.q.trim().toLowerCase();
      if (q) {
        const terms = q.split(/\s+/).filter(Boolean);
        list = list.filter((m) => {
          const hay = [m.name, m.provider, NX.categoryLabel(m.category), m.tagline, m.description, m.bestFor, (m.features || []).join(' '), (m.platforms || []).join(' '), m.pricing].join(' ').toLowerCase();
          return terms.every((t) => hay.indexOf(t) !== -1);
        });
      }
      if (state.category !== 'all') list = list.filter((m) => m.category === state.category);
      if (state.pricing !== 'all') list = list.filter((m) => String(m.pricing).toLowerCase() === state.pricing);
      if (state.saved) list = list.filter((m) => favs.indexOf(m.id) !== -1);
      if (state.sort === 'popular') list.sort(byPopular);
      else if (state.sort === 'newest') list.sort((a, b) => String(b.added || '').localeCompare(String(a.added || '')));
      else if (state.sort === 'az') list.sort((a, b) => a.name.localeCompare(b.name));
      else if (state.sort === 'za') list.sort((a, b) => b.name.localeCompare(a.name));
      return list;
    }

    function renderResults() {
      const host = document.getElementById('modelResults');
      const d = data();
      const list = filtered();
      const shown = list.slice(0, state.visible);
      const active = [];
      if (state.q) active.push('Search: “' + esc(state.q) + '”');
      if (state.category !== 'all') active.push(esc(NX.categoryLabel(state.category)));
      if (state.pricing !== 'all') active.push(esc(state.pricing.charAt(0).toUpperCase() + state.pricing.slice(1)));
      if (state.saved) active.push('Saved only');

      let html = '<div class="results-bar"><span>Showing <strong>' + shown.length + '</strong> of <strong>' + list.length + '</strong> model' + (list.length === 1 ? '' : 's') + (active.length ? ' · ' + active.join(' · ') : '') + '</span>' +
        (state.q || state.category !== 'all' || state.pricing !== 'all' || state.saved || state.sort !== 'popular' ? '<button type="button" class="btn btn-ghost btn-sm" data-clear-filters>Clear all filters ' + icon('x', 'icon icon-sm') + '</button>' : '<span class="small">Sorted by ' + (state.sort === 'popular' ? 'featured order' : state.sort === 'newest' ? 'newest added' : state.sort === 'az' ? 'name A–Z' : 'name Z–A') + '</span>') +
      '</div>';

      if (!list.length) {
        html += '<div class="empty-state reveal"><span class="icon-tile">' + icon(state.saved ? 'heart' : 'search') + '</span><h3>' + (state.saved ? 'No saved models match these filters' : 'No models match your search') + '</h3><p>' + (state.saved ? 'Save models with the heart button, or clear the saved-only filter to see the full directory.' : 'Try a shorter search, a different category or clear the filters to see all tools.') + '</p><button type="button" class="btn btn-primary" data-clear-filters>Clear filters</button></div>';
      } else {
        html += '<div class="model-grid cols-3" id="modelGrid">' + shown.map((m) => modelCard(m)).join('') + '</div>';
        if (list.length > shown.length) {
          html += '<div class="load-wrap"><button type="button" class="btn btn-secondary btn-lg" id="loadMoreModels">Load ' + Math.min(PAGE_SIZE, list.length - shown.length) + ' more models ' + icon('chevron-down', 'icon icon-sm') + '</button><span class="small muted">' + (list.length - shown.length) + ' more available</span></div>';
        } else {
          html += '<div class="load-wrap"><span class="small muted">You have reached the end of the directory.</span></div>';
        }
      }
      host.innerHTML = html;
      bindReveals(host);
    }

    function drawCategoryChips() {
      const d = data();
      document.getElementById('categoryChips').innerHTML = '<button type="button" class="filter-chip" data-category="all" aria-pressed="' + (state.category === 'all') + '">All models <span class="count">' + d.models.length + '</span></button>' +
        d.categories.map((c) => '<button type="button" class="filter-chip" data-category="' + esc(c.id) + '" aria-pressed="' + (state.category === c.id) + '">' + esc(c.name) + ' <span class="count">' + d.models.filter((m) => m.category === c.id).length + '</span></button>').join('');
    }

    root.classList.remove('page-loading');
    root.innerHTML =
      '<div class="container">' +
        '<div class="page-head">' +
          '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Explore Models</span></nav>' +
          '<div class="page-head-row"><div><span class="eyebrow">AI models directory</span><h1>Explore AI models.</h1><p class="lead">A curated directory of ' + data().models.length + ' tools across eight categories. Compare pricing labels, official links and editorial notes before you commit.</p></div>' +
          '<div class="page-head-actions"><a class="btn btn-secondary" href="' + URLS.compare + '">' + icon('layers', 'icon icon-sm') + ' Compare models</a><a class="btn btn-secondary" href="' + URLS.saved + '">' + icon('heart', 'icon icon-sm') + ' Saved models</a></div></div>' +
        '</div>' +
        '<form class="filter-panel" id="modelFilterForm" role="search" aria-label="Filter AI models" onsubmit="return false">' +
          '<div class="filter-row">' +
            '<div class="input-wrap"><label class="sr-only" for="modelSearch">Search models, providers or tasks</label>' + icon('search') + '<input class="input" id="modelSearch" type="search" placeholder="Search models, providers or tasks…" value="' + esc(state.q) + '" autocomplete="off"></div>' +
            '<div class="filter-selects">' +
              '<label class="sr-only" for="pricingFilter">Filter by pricing</label><select class="select" id="pricingFilter"><option value="all">All pricing</option><option value="free"' + (state.pricing === 'free' ? ' selected' : '') + '>Free</option><option value="freemium"' + (state.pricing === 'freemium' ? ' selected' : '') + '>Freemium</option><option value="paid"' + (state.pricing === 'paid' ? ' selected' : '') + '>Paid</option></select>' +
              '<label class="sr-only" for="sortFilter">Sort models</label><select class="select" id="sortFilter"><option value="popular"' + (state.sort === 'popular' ? ' selected' : '') + '>Featured order</option><option value="newest"' + (state.sort === 'newest' ? ' selected' : '') + '>Newest added</option><option value="az"' + (state.sort === 'az' ? ' selected' : '') + '>Name A–Z</option><option value="za"' + (state.sort === 'za' ? ' selected' : '') + '>Name Z–A</option></select>' +
            '</div>' +
            '<label class="saved-toggle"><input type="checkbox" id="savedOnly"' + (state.saved ? ' checked' : '') + '> Saved only</label>' +
          '</div>' +
          '<div class="chip-row scroll" id="categoryChips" role="group" aria-label="Filter by category"></div>' +
        '</form>' +
        '<div id="modelResults" aria-live="polite"></div>' +
        '<div class="disclosure-box">' + icon('info', 'icon icon-sm') + '<span><strong>How to read this directory:</strong> pricing labels, features, platforms and limitations were checked against official pages on ' + esc(NX.formatDate(data().verifiedOn)) + '. Strengths, editor notes and the featured order are editorial opinion. Confirm current prices with each provider.</span></div>' +
      '</div>';

    drawCategoryChips();
    renderResults();

    const searchInput = document.getElementById('modelSearch');
    let searchTimer = 0;
    searchInput.addEventListener('input', () => {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(() => {
        state.q = searchInput.value; state.visible = PAGE_SIZE; syncUrl(); renderResults();
      }, 140);
    });
    document.getElementById('pricingFilter').addEventListener('change', (e) => { state.pricing = e.target.value; state.visible = PAGE_SIZE; syncUrl(); renderResults(); });
    document.getElementById('sortFilter').addEventListener('change', (e) => { state.sort = e.target.value; state.visible = PAGE_SIZE; syncUrl(); renderResults(); });
    document.getElementById('savedOnly').addEventListener('change', (e) => { state.saved = e.target.checked; state.visible = PAGE_SIZE; syncUrl(); renderResults(); });
    document.getElementById('categoryChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-category]'); if (!chip) return;
      state.category = chip.getAttribute('data-category'); state.visible = PAGE_SIZE;
      drawCategoryChips(); syncUrl(); renderResults();
      document.getElementById('modelResults').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-clear-filters]')) {
        state.q = ''; state.category = 'all'; state.pricing = 'all'; state.sort = 'popular'; state.saved = false; state.visible = PAGE_SIZE;
        searchInput.value = ''; document.getElementById('pricingFilter').value = 'all'; document.getElementById('sortFilter').value = 'popular'; document.getElementById('savedOnly').checked = false;
        drawCategoryChips(); syncUrl(); renderResults();
      }
      if (e.target.closest('#loadMoreModels')) { state.visible += PAGE_SIZE; renderResults(); }
    });
    window.addEventListener('nexora:favorites', () => { if (state.saved) { state.visible = PAGE_SIZE; renderResults(); } });
  }

  /* ====================================================================== */
  /* Model detail                                                           */
  /* ====================================================================== */
  function initModelDetail() {
    const d = data();
    const id = NX.param('id');
    const m = d.models.find((x) => x.id === id);
    root.classList.remove('page-loading');
    if (!m) { renderNotFound('We could not find that model in the catalog. It may have been removed in the admin prototype.'); return; }
    Store.addRecent(m.id);
    updateMeta(m.name + ' review, pricing and features — NEXORA AI', m.tagline + ' Verified pricing label, features and limitations for ' + m.name + ' by ' + m.provider + '.');
    const catName = NX.categoryLabel(m.category);
    let related = d.models.filter((x) => x.id !== m.id && x.category === m.category).sort(byPopular).slice(0, 3);
    if (related.length < 3) d.models.filter((x) => x.id !== m.id && x.category !== m.category).sort(byPopular).forEach((x) => { if (related.length < 3) related.push(x); });
    const providerInfo = Store.providerInfo(m.provider);
    const fav = Store.isFavorite(m.id);

    root.innerHTML =
      '<div class="container">' +
        '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="' + URLS.models + '">Explore Models</a><span aria-hidden="true">/</span><a href="' + URLS.models + '?category=' + encodeURIComponent(m.category) + '">' + esc(catName) + '</a><span aria-hidden="true">/</span><span aria-current="page">' + esc(m.name) + '</span></nav>' +
        '<div class="page-head" style="padding-top:8px">' +
          '<div class="badge-row">' + NX.priceBadge(m.pricing) + '<span class="badge badge-outline">' + esc(catName) + '</span>' + (m.oldName ? '<span class="badge badge-warn">' + esc(m.oldName) + '</span>' : '') + (m.pick ? '<span class="badge badge-lime">' + esc(m.pick) + '</span>' : '') + '</div>' +
          '<h1>' + esc(m.name) + '</h1>' +
          '<p class="lead">' + esc(m.tagline) + '</p>' +
          '<div class="meta-line"><span>By <strong>' + esc(m.provider) + '</strong></span><span class="sep"></span><span>Catalog verified ' + esc(NX.formatDate(d.verifiedOn)) + '</span><span class="sep"></span><span>' + esc(m.bestFor) + '</span></div>' +
          '<div class="btn-row" style="margin-top:20px">' +
            '<a class="btn btn-primary" href="' + esc(m.website) + '" target="_blank" rel="noopener noreferrer">Visit official website' + icon('external', 'icon icon-sm') + '</a>' +
            '<a class="btn btn-secondary" href="' + safeCompareLink(m.id) + '">' + icon('layers', 'icon icon-sm') + ' Compare with another model</a>' +
            '<button type="button" class="btn btn-secondary' + (fav ? ' is-fav' : '') + '" data-fav="' + esc(m.id) + '" data-fav-name="' + esc(m.name) + '" aria-pressed="' + fav + '">' + icon('heart', 'icon icon-sm') + '<span class="save-label">' + (fav ? 'Saved' : 'Save') + '</span></button>' +
          '</div>' +
        '</div>' +

        '<div class="detail-layout">' +
          '<div class="detail-main">' +
            '<section class="preview-wrap reveal">' + NX.modelArt(m, { large: true }) +
              '<p class="preview-caption">' + icon('info', 'icon icon-sm') + '<span>Illustrative cover motif created for NEXORA AI. It is not an official screenshot or a sample of model output.</span></p>' +
            '</section>' +

            '<section class="detail-section reveal">' +
              '<span class="eyebrow mini">Overview</span><h2>What ' + esc(m.name) + ' is for</h2>' +
              '<p>' + esc(m.description) + '</p>' +
              '<p><strong>Best for:</strong> ' + esc(m.bestFor) + '</p>' +
              '<h3 style="margin:24px 0 14px;font-size:1.08rem">Main features</h3>' +
              '<ul class="feature-list">' + (m.features || []).map((f) => '<li><span class="check">' + icon('check', 'icon icon-sm') + '</span><span>' + esc(f) + '</span></li>').join('') + '</ul>' +
              '<div class="verified-line"><span class="badge badge-outline">' + icon('shield', 'icon icon-sm') + ' Checked against official pages</span><span>Features: ' + esc(NX.formatDate(d.verifiedOn)) + '</span></div>' +
            '</section>' +

            '<section class="detail-section reveal">' +
              '<div class="list-head"><div><span class="eyebrow mini">Pros and cons</span><h2>Strengths and limitations</h2></div><span class="badge badge-outline">Strengths: editorial</span></div>' +
              '<div class="two-col-list">' +
                '<div class="list-panel"><h3>' + icon('sparkles', 'icon icon-sm') + ' Strengths <span class="badge badge-outline">Editorial opinion</span></h3><ul class="bullet-list">' + (m.strengths || []).map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></div>' +
                '<div class="list-panel"><h3>' + icon('alert', 'icon icon-sm') + ' Limitations <span class="badge badge-outline">From official plans</span></h3><ul class="bullet-list limits">' + (m.limitations || []).map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul></div>' +
              '</div>' +
            '</section>' +

            '<section class="detail-section reveal" id="pricing">' +
              '<span class="eyebrow mini">Pricing and access</span><h2>Pricing information</h2>' +
              '<div class="price-grid">' +
                '<div class="price-box"><span class="k">Pricing model</span><div>' + NX.priceBadge(m.pricing) + '</div></div>' +
                '<div class="price-box"><span class="k">Free plan</span><p>' + esc(m.freePlan) + '</p></div>' +
              '</div>' +
              '<p style="margin-top:16px">' + esc(m.pricingNote) + '</p>' +
              '<div class="verified-line"><span class="badge badge-lime">' + icon('check', 'icon icon-sm') + ' Last updated ' + esc(NX.formatDate(d.verifiedOn)) + '</span><a class="link-arrow" href="' + esc(m.pricingUrl) + '" target="_blank" rel="noopener noreferrer">Check official pricing' + icon('external', 'icon icon-sm') + '</a></div>' +
              '<p class="small muted" style="margin-top:14px">NEXORA AI does not list numeric prices for third-party tools because plans and regional pricing change often. Always confirm the current price on the provider’s pricing page before you buy.</p>' +
            '</section>' +

            '<section class="review-card reveal" id="review">' +
              '<div class="review-head"><div><span class="eyebrow mini">Editorial review</span><h2>Our take on ' + esc(m.name) + '</h2></div></div>' +
              '<p>' + esc(m.editorNote) + '</p>' +
              '<p class="small" style="margin-top:12px"><strong>Editorial opinion.</strong> The commentary reflects the NEXORA editorial view on ' + esc(NX.formatDate(d.verifiedOn)) + '. It is not a claim from ' + esc(m.provider) + ' and does not replace your own test with a real brief.</p>' +
            '</section>' +

            '<section class="detail-section reveal">' +
              '<span class="eyebrow mini">Developer</span><h2>About ' + esc(m.provider) + '</h2>' +
              '<p>' + esc(providerInfo) + '</p>' +
              '<div class="verified-line"><span>Official site: </span><a class="link-arrow" href="' + esc(m.website) + '" target="_blank" rel="noopener noreferrer">' + esc(new URL(m.website).hostname.replace(/^www\./, '')) + icon('external', 'icon icon-sm') + '</a></div>' +
            '</section>' +
          '</div>' +

          '<aside class="detail-aside" aria-label="Model summary">' +
            '<div class="aside-card">' +
              '<h3>At a glance</h3>' +
              '<dl class="fact-list">' +
                '<div class="fact-row"><dt class="k">Category</dt><dd class="v"><a href="' + URLS.models + '?category=' + encodeURIComponent(m.category) + '">' + esc(catName) + '</a></dd></div>' +
                '<div class="fact-row"><dt class="k">Provider</dt><dd class="v">' + esc(m.provider) + '</dd></div>' +
                '<div class="fact-row"><dt class="k">Pricing</dt><dd class="v">' + NX.priceBadge(m.pricing) + '</dd></div>' +
                '<div class="fact-row"><dt class="k">Typical speed (editorial)</dt><dd class="v" style="font-weight:400;line-height:1.5">' + esc(NX.speedGuide(m.category)) + '</dd></div>' +
                '<div class="fact-row"><dt class="k">Free plan</dt><dd class="v">' + esc(String(m.freePlan).split(/[.—-]/)[0].trim()) + '</dd></div>' +
                '<div class="fact-row"><dt class="k">Verified</dt><dd class="v">' + esc(NX.formatDate(d.verifiedOn)) + '</dd></div>' +
                '<div class="fact-row"><dt class="k">Catalog added</dt><dd class="v">' + esc(NX.formatDate(m.added)) + '</dd></div>' +
              '</dl>' +
              '<div class="platform-tags"><div class="small muted" style="margin-bottom:6px">Supported platforms</div><div class="tag-row">' + (m.platforms || []).map((p) => '<span class="tag">' + esc(p) + '</span>').join('') + '</div></div>' +
              '<div class="aside-actions"><a class="btn btn-primary btn-block" href="' + esc(m.website) + '" target="_blank" rel="noopener noreferrer">Visit official website' + icon('external', 'icon icon-sm') + '</a>' +
              '<a class="btn btn-secondary btn-block" href="' + esc(m.pricingUrl) + '" target="_blank" rel="noopener noreferrer">Official pricing' + icon('external', 'icon icon-sm') + '</a></div>' +
            '</div>' +
            '<div class="aside-card">' +
              '<h3>How to read this page</h3>' +
              '<p class="small muted" style="line-height:1.65;margin-bottom:10px"><span class="badge badge-outline" style="margin-inline-end:6px">' + icon('shield', 'icon icon-sm') + 'Verified</span> Links, pricing label, free plan, features and official limits, checked ' + esc(NX.formatDate(d.verifiedOn)) + '.</p>' +
              '<p class="small muted" style="line-height:1.65"><span class="badge badge-lime" style="margin-inline-end:6px">Editorial</span> Strengths, “best for”, typical speed guide and review commentary.</p>' +
              '<div style="margin-top:12px"><a class="link-arrow small" href="' + URLS.about + '#how-we-label">Our evaluation method' + icon('arrow-right', 'icon icon-sm') + '</a></div>' +
            '</div>' +
          '</aside>' +
        '</div>' +

        '<section class="section-tight" aria-labelledby="relatedTitle">' +
          '<div class="mini-section-title"><h2 id="relatedTitle">Related AI models</h2><a class="link-arrow" href="' + URLS.models + '?category=' + encodeURIComponent(m.category) + '">More in ' + esc(catName) + icon('arrow-right', 'icon icon-sm') + '</a></div>' +
          '<div class="related-grid">' + related.map((r) => modelCard(r)).join('') + '</div>' +
        '</section>' +

        '<div class="disclosure-box">' + icon('info', 'icon icon-sm') + '<span><strong>Transparency:</strong> This is an independent editorial page. NEXORA AI does not currently run affiliate links or sponsored placements in this directory. If that changes, sponsored items and affiliate links will be labelled clearly.</span></div>' +
      '</div>';

    // JSON-LD helps search engines understand the reviewed item without inventing an offer price.
    const ld = { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: m.name, applicationCategory: 'BusinessApplication', operatingSystem: (m.platforms || []).join(', '), description: m.description, url: m.website, publisher: { '@type': 'Organization', name: 'NEXORA AI' } };
    const script = document.createElement('script'); script.type = 'application/ld+json'; script.id = 'dynamicJsonLd'; script.textContent = JSON.stringify(ld); document.head.appendChild(script);
    syncFavoriteButtons();
  }

  /* ====================================================================== */
  /* Reveal, 404, request forms                                             */
  /* ====================================================================== */
  let revealObserver = null;
  function bindReveals(scope) {
    const nodes = (scope || document).querySelectorAll('.reveal:not([data-reveal-bound])');
    if (!nodes.length) return;
    const reduce = (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || !('IntersectionObserver' in window);
    nodes.forEach((el) => {
      el.setAttribute('data-reveal-bound', '1');
      if (reduce) { el.classList.add('is-visible'); return; }
      if (!revealObserver) {
        revealObserver = new IntersectionObserver((entries, observer) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
          });
        }, { threshold: 0.06, rootMargin: '0px 0px -36px 0px' });
      }
      revealObserver.observe(el);
    });
    // Safety fallback: content must never stay hidden if the observer is
    // interrupted, the page is printed, or a full-page capture is taken.
    window.setTimeout(function () {
      document.querySelectorAll('.reveal:not(.is-visible)').forEach(function (el) { el.classList.add('is-visible'); });
    }, 1200);
  }

  function renderNotFound(message) {
    root.classList.remove('page-loading');
    updateMeta('Page not found — NEXORA AI', 'The page you requested could not be found.');
    root.innerHTML = '<div class="container"><div class="error-page">' +
      '<div class="error-code">4<span>0</span>4</div>' +
      '<span class="eyebrow">Lost in the model space</span>' +
      '<h1>This page is not in our catalog.</h1>' +
      '<p>' + esc(message || 'The address may be wrong, or the page may have moved. Try one of the routes below, or search the whole site.') + '</p>' +
      '<div class="btn-row" style="justify-content:center;margin-top:26px">' +
        '<a class="btn btn-primary btn-lg" href="/">Back to home' + icon('arrow-right', 'icon icon-sm') + '</a>' +
        '<a class="btn btn-secondary btn-lg" href="' + URLS.models + '">Explore AI models</a>' +
        '<button type="button" class="btn btn-secondary btn-lg" data-search-open>' + icon('search', 'icon icon-sm') + ' Search the site</button>' +
      '</div>' +
      '<div class="tag-row" style="justify-content:center;margin-top:26px"><a class="tag" href="' + URLS.experiments + '">Experiments</a><a class="tag" href="' + URLS.resources + '">Resources</a><a class="tag" href="' + URLS.services + '">AI Services</a><a class="tag" href="' + URLS.contact + '">Contact</a></div>' +
    '</div></div>';
    const btn = root.querySelector('[data-search-open]');
    if (btn) btn.addEventListener('click', openSearch);
  }

  function requestFormHtml(d, opts) {
    const options = opts || {};
    const preset = d.services.find((s) => s.id === options.service) || null;
    const subjectPrefix = isAr() ? 'طلب خدمة: ' : 'Service request: ';
    const subjectDefault = preset ? subjectPrefix + preset.name : '';
    const serviceOptions = '<option value="">Choose a service</option>' + d.services.map((s) => '<option value="' + esc(s.name) + '"' + (preset && preset.id === s.id ? ' selected' : '') + '>' + esc(s.name) + '</option>').join('');
    return '<form data-request-form novalidate>' +
      '<div class="notice" style="margin-bottom:20px">' + icon('info', 'icon icon-sm') + '<span><strong>Prototype notice:</strong> this form is not connected to email yet. A valid request is saved in this browser only and appears in the Admin prototype. Please do not enter confidential information.</span></div>' +
      '<div class="form-grid">' +
        '<div class="field" data-field="name"><label for="reqName">Full name</label><input class="input" id="reqName" name="name" type="text" autocomplete="name" placeholder="Your full name" aria-describedby="reqNameErr"><span class="error-text" id="reqNameErr">Please enter your full name (at least 2 characters).</span></div>' +
        '<div class="field" data-field="email"><label for="reqEmail">Email address</label><input class="input" id="reqEmail" name="email" type="email" autocomplete="email" placeholder="you@company.com" aria-describedby="reqEmailErr"><span class="error-text" id="reqEmailErr">Enter a valid email address, for example name@company.com.</span></div>' +
        '<div class="field" data-field="subject"><label for="reqSubject">Subject</label><input class="input" id="reqSubject" name="subject" type="text" placeholder="What is this request about?" value="' + esc(subjectDefault) + '" aria-describedby="reqSubjectErr"><span class="error-text" id="reqSubjectErr">Please add a short subject (at least 3 characters).</span></div>' +
        '<div class="field" data-field="service"><label for="reqService">Service type</label><select class="select" id="reqService" name="service" aria-describedby="reqServiceErr">' + serviceOptions + '</select><span class="error-text" id="reqServiceErr">Please choose the service you need.</span></div>' +
        '<div class="field full" data-field="message"><label for="reqMessage">Message</label><textarea class="textarea" id="reqMessage" name="message" placeholder="Tell us about your goal, timing, budget range and any links that help." aria-describedby="reqMessageHint reqMessageErr"></textarea><span class="hint" id="reqMessageHint">At least 20 characters. Do not include passwords, payment details or confidential data.</span><span class="error-text" id="reqMessageErr">Please write at least 20 characters so we can understand the request.</span></div>' +
      '</div>' +
      '<div class="btn-row" style="margin-top:20px"><button class="btn btn-primary btn-lg" type="submit">Send request' + icon('arrow-right', 'icon icon-sm') + '</button><span class="small muted">No request is sent from this prototype. It is stored locally for review in Admin.</span></div>' +
    '</form>';
  }

  function requestSuccessHtml(req) {
    const first = String(req.name || 'there').trim().split(/\s+/)[0];
    return '<div class="success-panel" role="status">' +
      '<span class="icon-tile lime">' + icon('check', 'icon icon-lg') + '</span>' +
      '<span class="eyebrow mini">Saved in this browser</span>' +
      '<h2>Thank you, ' + esc(first) + '.</h2>' +
      '<p><strong>Your request was not sent.</strong> This prototype has no email or backend service connected. The request was saved on this device so you can review it in the Admin prototype under Customer Requests.</p>' +
      '<span class="ref-code">Reference: ' + esc(req.id) + '</span>' +
      '<p class="small muted">To make this form live, connect a form backend or email service. Do not use it for confidential information until then.</p>' +
      '<div class="btn-row" style="justify-content:center;margin-top:10px"><button type="button" class="btn btn-primary" data-request-again>Send another request</button><a class="btn btn-secondary" href="' + URLS.services + '">Back to services</a></div>' +
    '</div>';
  }

  function validateRequestForm(form) {
    const checks = {
      name: (v) => v.trim().length >= 2,
      email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()),
      subject: (v) => v.trim().length >= 3,
      service: (v) => !!v,
      message: (v) => v.trim().length >= 20
    };
    let firstInvalid = null;
    Object.keys(checks).forEach((name) => {
      const field = form.querySelector('[data-field="' + name + '"]');
      if (!field) return;
      const control = field.querySelector('input, select, textarea');
      const ok = checks[name](control.value || '');
      field.classList.toggle('has-error', !ok);
      if (ok) control.removeAttribute('aria-invalid'); else { control.setAttribute('aria-invalid', 'true'); if (!firstInvalid) firstInvalid = control; }
    });
    if (firstInvalid) { firstInvalid.focus(); return false; }
    return true;
  }

  /* ====================================================================== */
  /* Experiments                                                            */
  /* ====================================================================== */
  function initExperiments() {
    const d = data();
    const cats = ['All'].concat(Array.from(new Set(d.experiments.map((e) => e.category))));
    let active = NX.param('category');
    if (!cats.includes(active)) active = 'All';
    root.classList.remove('page-loading');
    root.innerHTML = '<div class="container">' +
      '<div class="page-head">' +
        '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Experiments</span></nav>' +
        '<span class="eyebrow">Interactive AI experiments</span><h1>Learn by seeing the work.</h1>' +
        '<p class="lead">Recorded demonstrations that show the brief, the steps, the tools and the result. Every experiment states clearly what is real, what is recorded and what was made as an editorial sample.</p>' +
      '</div>' +
      '<section class="finder-panel" aria-labelledby="finderTitle">' +
        '<div class="finder-head"><div><span class="eyebrow mini">Hands-on tool</span><h2 id="finderTitle">AI Tool Finder</h2><p>Answer three quick questions. We shortlist tools from the directory and link you to their official sites.</p></div><span class="icon-tile lime">' + icon('sparkles') + '</span></div>' +
        '<div class="finder-grid">' +
          '<div class="field"><label for="finderTask">What do you want to do?</label><select class="select" id="finderTask"><option value="">Choose a task</option>' + d.categories.map((c) => '<option value="' + esc(c.id) + '">' + esc(c.name) + '</option>').join('') + '</select></div>' +
          '<div class="field"><label for="finderBudget">Budget</label><select class="select" id="finderBudget"><option value="any">Any pricing</option><option value="free">Free</option><option value="freemium">Freemium</option><option value="paid">Paid</option></select></div>' +
          '<div class="field"><label for="finderPlatform">Platform</label><select class="select" id="finderPlatform"><option value="any">Any platform</option><option value="web">Web</option><option value="mobile">Mobile</option><option value="desktop">Desktop</option><option value="api">API</option></select></div>' +
          '<button type="button" class="btn btn-primary" id="runFinder">Find my tools' + icon('arrow-right', 'icon icon-sm') + '</button>' +
        '</div>' +
        '<div id="finderResults" class="finder-results" aria-live="polite"><p class="small finder-hint">' + icon('info', 'icon icon-sm') + 'This finder runs in your browser from the catalog above. It is not a live AI model and it does not rank tools by paid placement.</p></div>' +
      '</section>' +
      '<div class="notice notice-lime" style="margin-bottom:26px">' + icon('info', 'icon icon-sm') + '<span><strong>Honesty rule:</strong> none of these experiments runs a live AI model. Each one is a recorded walkthrough, an interactive comparison or a static sample made for this prototype.</span></div>' +
      '<div class="filter-panel"><div class="chip-row scroll" id="expChips" role="group" aria-label="Filter experiments by category"></div></div>' +
      '<div id="expResults" aria-live="polite"></div>' +
      '<section class="section-tight"><div class="detail-section" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px"><div><span class="eyebrow mini">Have a brief in mind?</span><h2 style="font-size:clamp(1.4rem,2.2vw,1.9rem)">Turn an experiment into a project.</h2><p class="muted" style="margin-top:8px">We adapt these workflows for real campaigns, products and teams.</p></div><a class="btn btn-primary btn-lg" href="' + URLS.services + '#request">Request a service' + icon('arrow-right', 'icon icon-sm') + '</a></div></section>' +
    '</div>';

    function drawChips() {
      document.getElementById('expChips').innerHTML = cats.map((c) => '<button type="button" class="filter-chip" data-exp-cat="' + esc(c) + '" aria-pressed="' + (active === c) + '">' + esc(c) + ' <span class="count">' + (c === 'All' ? d.experiments.length : d.experiments.filter((e) => e.category === c).length) + '</span></button>').join('');
    }
    function drawResults() {
      const host = document.getElementById('expResults');
      const list = d.experiments.filter((e) => active === 'All' || e.category === active).sort(byDateDesc);
      host.innerHTML = '<div class="results-bar"><span>Showing <strong>' + list.length + '</strong> recorded experiment' + (list.length === 1 ? '' : 's') + (active !== 'All' ? ' in <strong>' + esc(active) + '</strong>' : '') + '</span></div>' +
        '<div class="exp-grid exp-grid-page">' + list.map((e, i) => expCard(e, i)).join('') + '</div>';
      bindReveals(host);
    }
    drawChips(); drawResults();

    // AI Tool Finder: a deterministic, client-side shortlist. It does not call an AI model.
    function platformMatch(m, wanted) {
      if (!wanted || wanted === 'any') return true;
      const text = (m.platforms || []).join(' ').toLowerCase();
      if (wanted === 'web') return /web|chatgpt|chrome/.test(text);
      if (wanted === 'mobile') return /ios|android|mobile/.test(text);
      if (wanted === 'desktop') return /desktop|windows|macos|linux|ide/.test(text);
      if (wanted === 'api') return /api|sdk|cli/.test(text);
      return true;
    }
    function runFinder() {
      const host = document.getElementById('finderResults');
      const task = document.getElementById('finderTask').value;
      const budget = document.getElementById('finderBudget').value;
      const platform = document.getElementById('finderPlatform').value;
      if (!task) {
        host.innerHTML = '<p class="small finder-hint">' + icon('info', 'icon icon-sm') + 'Pick a task first.</p>';
        document.getElementById('finderTask').focus();
        return;
      }
      const matches = d.models.filter((m) => m.category === task && (budget === 'any' || String(m.pricing).toLowerCase() === budget) && platformMatch(m, platform));
      if (!matches.length) {
        host.innerHTML = '<div class="notice"><span>No exact match. Try a wider budget or platform.</span></div>';
        return;
      }
      const ranked = matches.slice().sort((a, b) => {
        const score = (m) => (m.featured ? 2 : 0) + (m.pick ? 1 : 0);
        return score(b) - score(a);
      }).slice(0, 3);
      host.innerHTML = '<div class="finder-results-head"><strong>' + ranked.length + ' ' + (window.NXI18n && window.NXI18n.isAr ? (ranked.length === 1 ? 'أداة مختارة' : 'أدوات مختارة') : 'shortlisted ' + (ranked.length === 1 ? 'tool' : 'tools')) + '</strong><span class="small muted">' + (window.NXI18n && window.NXI18n.isAr ? 'قائمة مختارة · وليس ترتيباً مدفوعاً' : 'Shortlist · not a paid ranking') + '</span></div>' +
        '<div class="finder-result-grid">' + ranked.map((m) => {
          const other = d.models.find((x) => x.id !== m.id && x.category === m.category) || d.models.find((x) => x.id !== m.id);
          return '<article class="finder-result"><div class="finder-result-top"><h3><a href="' + modelUrl(m.id) + '">' + esc(m.name) + '</a></h3>' + NX.priceBadge(m.pricing) + '</div>' +
            '<p class="small">' + esc(m.tagline) + '</p><span class="small muted">' + esc(NX.categoryLabel(m.category)) + ' · ' + esc(m.provider) + '</span>' +
            '<div class="btn-row"><a class="btn btn-primary btn-sm" href="' + esc(m.website) + '" target="_blank" rel="noopener noreferrer">Try it' + icon('external', 'icon icon-sm') + '</a>' +
            '<a class="btn btn-secondary btn-sm" href="' + URLS.compare + '?a=' + encodeURIComponent(m.id) + '&b=' + encodeURIComponent(other ? other.id : '') + '">Compare</a>' +
            '<a class="link-arrow small" href="' + modelUrl(m.id) + '">View details' + icon('arrow-right', 'icon icon-sm') + '</a></div></article>';
        }).join('') + '</div>';
      if (window.NXI18n && window.NXI18n.isAr) window.NXI18n.apply(host);
    }
    document.getElementById('runFinder').addEventListener('click', runFinder);
    root.querySelectorAll('.finder-grid select').forEach((sel) => sel.addEventListener('change', () => { if (document.getElementById('finderTask').value) runFinder(); }));

    document.getElementById('expChips').addEventListener('click', (event) => {
      const chip = event.target.closest('[data-exp-cat]'); if (!chip) return;
      active = chip.getAttribute('data-exp-cat'); drawChips(); drawResults();
    });
  }

  function compareSliderHtml(base, top, rangeLabel, leftLabel, rightLabel) {
    return '<div class="compare" data-compare style="--pos:50%">' +
      '<img src="' + esc(base.src) + '" alt="' + esc(base.alt) + '" loading="lazy" width="1184" height="888">' +
      '<img class="compare-top" src="' + esc(top.src) + '" alt="' + esc(top.alt) + '" loading="lazy" width="1184" height="888">' +
      '<span class="compare-label left">' + esc(leftLabel) + '</span><span class="compare-label right">' + esc(rightLabel) + '</span>' +
      '<span class="compare-handle" aria-hidden="true"></span>' +
      '<input type="range" min="0" max="100" value="50" step="0.5" aria-label="' + esc(rangeLabel) + '">' +
    '</div>';
  }

  function initExperimentDetail() {
    const d = data();
    const e = d.experiments.find((x) => x.id === NX.param('id'));
    root.classList.remove('page-loading');
    if (!e) { renderNotFound('We could not find that experiment. Browse all recorded experiments to find the one you need.'); return; }
    updateMeta(e.title + ' — NEXORA AI Experiments', e.excerpt);
    const related = d.experiments.filter((x) => x.id !== e.id).sort(byDateDesc).slice(0, 3);
    const g = e.gallery || [];
    const serviceMap = { 'Image generation': 'ai-image-creation', 'Text-to-image comparison': 'ai-branding-design', 'AI video': 'ai-video-advertising', 'Voice generation': 'ai-content-creation', 'AI coding': 'ai-website-development', 'Before and after': 'ai-image-creation' };
    const serviceId = e.serviceId || serviceMap[e._sourceCategory || e.category] || 'ai-image-creation';
    const firstTool = d.models.find((x) => x.id === (e.tools || [])[0]);

    let media = '';
    if (e.mode === 'image') {
      const img = g[0] || { src: e.cover, alt: e.title, caption: '' };
      media = '<figure style="margin:0"><img src="' + esc(img.src) + '" alt="' + esc(img.alt) + '" style="width:100%;border-radius:var(--radius-lg);object-fit:cover;aspect-ratio:4/3" width="1184" height="888" loading="lazy"><figcaption class="media-caption">' + icon('info', 'icon icon-sm') + '<span>' + esc(img.caption || '') + (window.NXI18n && window.NXI18n.isAr ? ' معرض ثابت — ليس توليداً مباشراً.' : ' Static gallery — not live generation.') + '</span></figcaption></figure>';
    } else if (e.mode === 'compare' || e.mode === 'beforeafter') {
      const isCompare = e.mode === 'compare';
      const base = isCompare ? g[0] : g[1];
      const top = isCompare ? g[1] : g[0];
      media = compareSliderHtml(base, top, 'Drag to compare the two images', isCompare ? 'Direction A' : 'Before', isCompare ? 'Direction B' : 'After') +
        '<p class="compare-help">' + icon('arrow-left', 'icon icon-sm') + ' Drag the handle, or use the arrow keys when the slider is focused, to compare both images. ' + icon('arrow-right', 'icon icon-sm') + '</p>' +
        '<div class="storyboard-grid" style="grid-template-columns:1fr 1fr;margin-top:16px">' + g.map((x, i) => '<figure><img src="' + esc(x.src) + '" alt="' + esc(x.alt) + '" loading="lazy" width="1184" height="888"><figcaption><span class="frame-no">' + (isCompare ? (i === 0 ? 'Direction A' : 'Direction B') : (i === 0 ? 'Before' : 'After')) + '</span>' + esc(x.caption) + '</figcaption></figure>').join('') + '</div>';
    } else if (e.mode === 'storyboard') {
      media = '<div class="storyboard-grid">' + g.map((x, i) => '<figure><img src="' + esc(x.src) + '" alt="' + esc(x.alt) + '" loading="lazy" width="1392" height="752"><figcaption><span class="frame-no">Shot ' + String(i + 1).padStart(2, '0') + '</span>' + esc(x.caption) + '</figcaption></figure>').join('') + '</div>' +
        '<p class="media-caption">' + icon('info', 'icon icon-sm') + '<span>Storyboard frames only. No finished video is shown, and no video model runs on this page.</span></p>';
    } else if (e.mode === 'voice') {
      let bars = '';
      for (let i = 0; i < 56; i += 1) {
        const h = 22 + Math.round(Math.abs(Math.sin(i * 1.37) * Math.cos(i * 0.53)) * 68 + (i % 5) * 2);
        bars += '<i style="height:' + Math.min(100, h) + '%;animation-delay:' + ((i % 9) * 0.07).toFixed(2) + 's"></i>';
      }
      media = '<div class="voice-card"><div class="waveform" id="voiceWave" aria-hidden="true">' + bars + '</div>' +
        '<div class="script-box">' + esc(e.script || '') + '</div>' +
        '<div class="voice-controls"><button type="button" class="btn btn-primary" data-voice-play>' + icon('volume', 'icon icon-sm') + '<span>Play browser voice preview</span></button><span class="badge badge-outline">Browser speech engine · not an AI model</span></div>' +
        '<p class="media-caption" id="voiceNote">' + icon('info', 'icon icon-sm') + '<span>The preview uses your device’s built-in speech synthesis. It is a reading aid, not an ElevenLabs or Murf AI output. No recorded AI audio file is bundled in this prototype.</span></p></div>';
    } else if (e.mode === 'code') {
      media = '<div class="code-grid">' +
        '<div class="code-card"><div class="code-head"><span>Before · ' + esc(e.language || 'code') + '</span><span class="badge badge-outline">Bug</span></div><pre><code>' + esc(e.codeBefore || '') + '</code></pre></div>' +
        '<div class="code-card after"><div class="code-head"><span>After · suggested patch</span><span class="badge badge-lime">' + icon('check', 'icon icon-sm') + ' Reviewed</span></div><pre><code>' + esc(e.codeAfter || '') + '</code></pre></div>' +
      '</div><p class="media-caption">' + icon('info', 'icon icon-sm') + '<span>Static before/after code sample recorded for this prototype. It is not live output from a coding agent and does not benchmark the tools listed.</span></p>';
    }

    root.innerHTML = '<div class="container">' +
      '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="' + URLS.experiments + '">Experiments</a><span aria-hidden="true">/</span><span aria-current="page">' + esc(e.title) + '</span></nav>' +
      '<div class="page-head" style="padding-top:8px">' +
        '<div class="badge-row"><span class="badge badge-dark">' + icon('play', 'icon icon-sm') + ' Recorded demonstration</span><span class="badge badge-outline">' + esc(e.category) + '</span><span class="badge badge-outline">' + esc(e.level) + '</span></div>' +
        '<h1 style="max-width:980px">' + esc(e.title) + '</h1>' +
        '<p class="lead">' + esc(e.excerpt) + '</p>' +
        '<div class="meta-line"><span>' + esc(NX.formatDate(e.date)) + '</span><span class="sep"></span><span>' + esc(e.duration) + '</span><span class="sep"></span><span>' + esc((e.tools || []).length) + ' tools explored</span></div>' +
      '</div>' +
      ((e.mode === 'image' || e.mode === 'voice') ? '<div class="exp-detail-hero reveal"><img src="' + esc(e.cover) + '" alt="' + esc(e.title) + ' cover illustration" width="1184" height="888"></div>' : '') +
      '<div class="exp-detail-layout">' +
        '<div class="detail-main">' +
          '<div class="notice notice-lime reveal">' + icon('info', 'icon icon-sm') + '<span><strong>Recorded demonstration, not a live model.</strong> ' + esc(e.disclosure) + '</span></div>' +
          '<section class="detail-section reveal">' +
            '<span class="eyebrow mini">The brief</span><h2>What we set out to show</h2>' +
            '<p>' + esc(e.description) + '</p>' +
            (e.prompt ? '<div class="prompt-box"><span class="eyebrow mini">' + (e.mode === 'voice' ? 'Direction notes' : 'Prompt / brief used') + '</span><p>' + esc(e.prompt) + '</p></div>' : '') +
          '</section>' +
          '<section class="detail-section reveal">' +
            '<span class="eyebrow mini">Demonstration media</span><h2>What it looks like</h2>' +
            media +
          '</section>' +
          '<section class="detail-section reveal">' +
            '<span class="eyebrow mini">Step by step</span><h2>How we did it</h2>' +
            '<div class="steps-list">' + (e.steps || []).map((s) => '<div class="step-item"><div><h4>' + esc(s.title) + '</h4><p>' + esc(s.text) + '</p></div></div>').join('') + '</div>' +
          '</section>' +
          '<section class="detail-section reveal">' +
            '<span class="eyebrow mini">Results</span><h2>What we got</h2>' +
            '<ul class="feature-list" style="grid-template-columns:1fr">' + (e.results || []).map((r) => '<li><span class="check">' + icon('check', 'icon icon-sm') + '</span><span>' + esc(r) + '</span></li>').join('') + '</ul>' +
            '<div class="takeaway"><span class="eyebrow mini">Takeaway</span><p>' + esc(e.takeaway) + '</p></div>' +
          '</section>' +
        '</div>' +
        '<aside class="detail-aside" aria-label="Experiment summary">' +
          '<div class="aside-card">' +
            '<h3>At a glance</h3>' +
            '<dl class="fact-list">' +
              '<div class="fact-row"><dt class="k">Type</dt><dd class="v">Recorded demo</dd></div>' +
              '<div class="fact-row"><dt class="k">Category</dt><dd class="v">' + esc(e.category) + '</dd></div>' +
              '<div class="fact-row"><dt class="k">Level</dt><dd class="v">' + esc(e.level) + '</dd></div>' +
              '<div class="fact-row"><dt class="k">Time</dt><dd class="v">' + esc(e.duration) + '</dd></div>' +
              '<div class="fact-row"><dt class="k">Published</dt><dd class="v">' + esc(NX.formatDate(e.date)) + '</dd></div>' +
            '</dl>' +
            '<div class="platform-tags"><div class="small muted" style="margin-bottom:6px">Tools used in this workflow</div><div class="tag-row">' + toolTags(e.tools) + '</div></div>' +
          '</div>' +
          '<div class="aside-card">' +
            '<h3>Want this for your brand?</h3>' +
            '<p class="small muted" style="line-height:1.65;margin-bottom:14px">We can adapt this workflow to a real brief, with a written scope and a clear price before work starts.</p>' +
            '<a class="btn btn-primary btn-block" href="' + URLS.contact + '?service=' + encodeURIComponent(serviceId) + '#request">Request a similar project' + icon('arrow-right', 'icon icon-sm') + '</a>' +
            (firstTool ? '<a class="btn btn-secondary btn-block" style="margin-top:8px" href="' + esc(firstTool.website) + '" target="_blank" rel="noopener noreferrer">Try it: ' + esc(firstTool.name) + icon('external', 'icon icon-sm') + '</a>' : '') +
          '</div>' +
        '</aside>' +
      '</div>' +
      '<section class="section-tight"><div class="mini-section-title"><h2>More experiments</h2><a class="link-arrow" href="' + URLS.experiments + '">All experiments' + icon('arrow-right', 'icon icon-sm') + '</a></div><div class="exp-grid">' + related.map((x, i) => expCard(x, i)).join('') + '</div></section>' +
    '</div>';

    // Compare sliders
    root.querySelectorAll('[data-compare] input[type="range"]').forEach((input) => {
      input.addEventListener('input', () => { input.closest('[data-compare]').style.setProperty('--pos', input.value + '%'); });
    });

    // Browser speech preview for voice experiments. Clearly labelled as a reading aid.
    const voiceBtn = root.querySelector('[data-voice-play]');
    if (voiceBtn) {
      const wave = root.querySelector('#voiceWave');
      const label = voiceBtn.querySelector('span');
      const note = root.querySelector('#voiceNote');
      const resetVoice = () => { wave.classList.remove('play'); label.textContent = 'Play browser voice preview'; voiceBtn.querySelector('svg').outerHTML = icon('volume', 'icon icon-sm'); };
      if (!('speechSynthesis' in window) || typeof window.SpeechSynthesisUtterance === 'undefined') {
        voiceBtn.disabled = true; label.textContent = 'Speech preview not supported here';
        note.innerHTML = icon('info', 'icon icon-sm') + '<span>This browser does not offer built-in speech synthesis. The script and workflow above are still complete; no AI audio file is bundled.</span>';
      } else {
        let speaking = false;
        voiceBtn.addEventListener('click', () => {
          if (speaking) { window.speechSynthesis.cancel(); speaking = false; resetVoice(); return; }
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(e.script || '');
          utterance.lang = 'en-US'; utterance.rate = 0.95;
          utterance.onend = () => { speaking = false; resetVoice(); };
          utterance.onerror = () => { speaking = false; resetVoice(); };
          speaking = true; wave.classList.add('play'); label.textContent = 'Stop preview'; voiceBtn.querySelector('svg').outerHTML = icon('pause', 'icon icon-sm');
          window.speechSynthesis.speak(utterance);
        });
        window.addEventListener('pagehide', () => { try { window.speechSynthesis.cancel(); } catch (error) { /* ignore */ } });
      }
    }
  }

  /* ====================================================================== */
  /* Services                                                               */
  /* ====================================================================== */
  function initServices() {
    const d = data();
    const wanted = NX.param('service');
    const presetId = d.services.some((s) => s.id === wanted) ? wanted : '';
    const steps = [
      ['Brief', 'Tell us the goal, audience, timing and budget range through the request form.'],
      ['Written scope', 'We reply with a short scope, fixed price, deliverables and assumptions. Nothing starts until you approve it.'],
      ['Production', 'We share work in progress at agreed checkpoints, so feedback arrives before the final polish.'],
      ['Handover', 'You receive the source files, exports and a short guide to reuse what we built.']
    ];
    root.classList.remove('page-loading');
    root.innerHTML = '<div class="container">' +
      '<div class="page-head">' +
        '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">AI Services</span></nav>' +
        '<div class="page-head-row"><div><span class="eyebrow">AI services</span><h1>AI services for teams that want to ship.</h1><p class="lead">Clear deliverables, published starting prices and a human edit on every output. Pick a service or send us the problem and we will suggest the smallest useful scope.</p></div>' +
        '<div class="page-head-actions"><a class="btn btn-primary" href="#request">Request a service' + icon('arrow-down', 'icon icon-sm') + '</a></div></div>' +
      '</div>' +
      '<div class="notice notice-lime" style="margin-bottom:28px">' + icon('info', 'icon icon-sm') + '<span><strong>Transparent by design:</strong> NEXORA AI is a new studio. We do not publish client logos or results we cannot verify. Every project starts with a written scope and a fixed price before work begins.</span></div>' +
      '<section aria-labelledby="servicesListTitle">' +
        '<div class="mini-section-title"><h2 id="servicesListTitle">Six ways we can help</h2><span class="small muted">Starting prices in USD · editable in Admin</span></div>' +
        '<div class="service-grid">' + d.services.map((s, i) => serviceCard(s, i, { full: true })).join('') + '</div>' +
      '</section>' +
      '<section class="section" aria-labelledby="processTitle">' +
        '<div class="section-head reveal"><div><span class="eyebrow">How we work</span><h2 id="processTitle">A small, predictable process.</h2><p class="lead">No long discovery decks. Four steps, clear checkpoints and one person accountable for the result.</p></div></div>' +
        '<div class="process-grid">' + steps.map((s, i) => '<div class="process-step reveal' + (i ? ' reveal-delay-' + i : '') + '"><span class="rec-num">' + String(i + 1).padStart(2, '0') + '</span><h3>' + s[0] + '</h3><p>' + s[1] + '</p></div>').join('') + '</div>' +
      '</section>' +
      '<section class="section" id="request" aria-labelledby="requestTitle" style="scroll-margin-top:96px">' +
        '<div class="section-head reveal"><div><span class="eyebrow">Request a service</span><h2 id="requestTitle">Tell us what you need.</h2><p class="lead">Choose a service and describe the outcome you want. In this prototype the form saves locally so you can test the workflow in Admin.</p></div></div>' +
        '<div class="contact-layout">' +
          '<div class="contact-card" data-request-wrap data-service="' + esc(presetId) + '">' + requestFormHtml(d, { service: presetId }) + '</div>' +
          '<aside class="contact-aside">' +
            '<div class="contact-info"><h3>What happens next</h3><p>In a live setup, your request goes to the NEXORA AI inbox and we reply within two business days with a scope and price. In this prototype it stays in your browser and appears in Admin.</p></div>' +
            '<div class="contact-info"><h3>Not sure which service fits?</h3><p>Choose the closest option and describe the real problem in your message. We will tell you if a smaller scope is better.</p><a class="link-arrow small" href="' + URLS.compare + '" style="margin-top:10px">Compare AI tools first' + icon('arrow-right', 'icon icon-sm') + '</a></div>' +
            '<div class="contact-info"><h3>Good requests include</h3><ul class="bullet-list" style="margin-top:8px"><li>A clear outcome and audience</li><li>Your deadline and any fixed dates</li><li>A realistic budget range</li><li>Links to existing brand or product material</li></ul></div>' +
          '</aside>' +
        '</div>' +
      '</section>' +
    '</div>';
    updateMeta('AI Services — NEXORA AI', 'AI image creation, video advertising, branding, website development, content and automation consulting with published starting prices.');
  }

  /* ====================================================================== */
  /* Compare                                                                */
  /* ====================================================================== */
  function initCompare() {
    const d = data();
    const list = d.models.slice().sort(byPopular);
    const valid = (id) => list.some((m) => m.id === id);
    let a = valid(NX.param('a')) ? NX.param('a') : 'chatgpt';
    let b = valid(NX.param('b')) ? NX.param('b') : (a === 'claude' ? 'chatgpt' : 'claude');
    let c = valid(NX.param('c')) ? NX.param('c') : '';

    function optionList(selected, placeholder) {
      let html = '<option value="">' + esc(placeholder) + '</option>';
      d.categories.forEach((cat) => {
        const items = list.filter((m) => m.category === cat.id);
        if (!items.length) return;
        html += '<optgroup label="' + esc(cat.name) + '">' + items.map((m) => '<option value="' + esc(m.id) + '"' + (m.id === selected ? ' selected' : '') + '>' + esc(m.name) + ' — ' + esc(m.provider) + '</option>').join('') + '</optgroup>';
      });
      return html;
    }

    root.classList.remove('page-loading');
    root.innerHTML = '<div class="container">' +
      '<div class="page-head">' +
        '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Compare AI</span></nav>' +
        '<span class="eyebrow">AI comparison</span><h1>Compare AI models side by side.</h1>' +
        '<p class="lead">Choose two or three tools and compare purpose, features, pricing label, free-plan access, platforms, strengths and limitations. Verified facts and editorial opinion are marked separately.</p>' +
      '</div>' +
      '<div class="filter-panel" style="margin-bottom:18px">' +
        '<div class="compare-picker">' +
          '<div class="field"><label for="compareA">Model A</label><select class="select" id="compareA">' + optionList(a, 'Choose a model') + '</select></div>' +
          '<div class="field"><label for="compareB">Model B</label><select class="select" id="compareB">' + optionList(b, 'Choose a model') + '</select></div>' +
          '<div class="field"><label for="compareC">Model C <span class="muted">(optional)</span></label><select class="select" id="compareC">' + optionList(c, 'Add a third model') + '</select></div>' +
        '</div>' +
        '<div class="compare-note"><span class="small muted">' + icon('info', 'icon icon-sm') + ' Pick different tools in each field. The URL updates so you can share this comparison.</span><a class="link-arrow small" href="' + URLS.models + '">Browse all ' + list.length + ' models' + icon('arrow-right', 'icon icon-sm') + '</a></div>' +
      '</div>' +
      '<div id="compareOut" aria-live="polite"></div>' +
      '<div class="disclosure-box">' + icon('info', 'icon icon-sm') + '<span><strong>How to read this comparison:</strong> pricing labels, free plans, platforms and official limits were checked on ' + esc(NX.formatDate(d.verifiedOn)) + '. Rows marked “Editorial opinion” are NEXORA’s view. No numeric third-party prices are shown because plans change; use the official pricing links.</span></div>' +
    '</div>';

    function renderComparison() {
      const out = document.getElementById('compareOut');
      const selected = [a, b, c].filter(Boolean);
      window.history.replaceState(null, '', URLS.compare + '?a=' + encodeURIComponent(a) + '&b=' + encodeURIComponent(b) + (c ? '&c=' + encodeURIComponent(c) : ''));
      if (new Set(selected).size !== selected.length) {
        out.innerHTML = '<div class="empty-state"><span class="icon-tile">' + icon('layers') + '</span><h3>Choose different models</h3><p>The same tool is selected twice. Pick another model in one of the fields to see a useful comparison.</p></div>';
        return;
      }
      if (selected.length < 2) {
        out.innerHTML = '<div class="empty-state"><span class="icon-tile">' + icon('layers') + '</span><h3>Select at least two models</h3><p>Choose a tool in both the Model A and Model B fields to build the table.</p></div>';
        return;
      }
      const models = selected.map((id) => list.find((m) => m.id === id));
      const rows = [
        ['Category', (m) => '<a class="tag" href="' + URLS.models + '?category=' + encodeURIComponent(m.category) + '">' + esc(NX.categoryLabel(m.category)) + '</a>'],
        ['Main purpose', (m) => '<strong>' + esc(m.tagline) + '</strong><br><span class="muted">Best for: ' + esc(m.bestFor) + '</span>'],
        ['Pricing', (m) => NX.priceBadge(m.pricing) + '<br><span class="small muted">' + esc(m.pricingNote) + '</span><br><a class="link-arrow small" style="margin-top:8px" href="' + esc(m.pricingUrl) + '" target="_blank" rel="noopener noreferrer">Official pricing' + icon('external', 'icon icon-sm') + '</a>'],
        ['Output speed (editorial guide)', (m) => '<span class="small">' + esc(NX.speedGuide(m.category)) + '</span>'],
        ['Free plan', (m) => '<span class="small">' + esc(m.freePlan) + '</span>'],
        ['Platforms', (m) => '<div class="tag-row">' + (m.platforms || []).map((p) => '<span class="tag">' + esc(p) + '</span>').join('') + '</div>'],
        ['Key features', (m) => '<ul class="bullet-list small-list">' + (m.features || []).map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul>'],
        ['Strengths<span class="editorial-note">Editorial opinion</span>', (m) => '<ul class="bullet-list small-list">' + (m.strengths || []).map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul>'],
        ['Limitations', (m) => '<ul class="bullet-list limits small-list">' + (m.limitations || []).map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul>'],
        ['Source and update date', (m) => '<span class="small">Official website and pricing page checked ' + esc(NX.formatDate(d.verifiedOn)) + '. Speed is an editorial estimate, not a benchmark.</span><br><a class="link-arrow small" style="margin-top:8px" href="' + URLS.about + '#how-we-label">How we label content' + icon('arrow-right', 'icon icon-sm') + '</a>'],
        ['Official links', (m) => '<div class="btn-row"><a class="btn btn-primary btn-sm" href="' + esc(m.website) + '" target="_blank" rel="noopener noreferrer">Website' + icon('external', 'icon icon-sm') + '</a><a class="btn btn-secondary btn-sm" href="' + modelUrl(m.id) + '">Review</a></div>']
      ];
      const head = '<tr><th scope="col">Comparison</th>' + models.map((m) => '<th scope="col"><div class="compare-model-head">' + NX.modelArt(m) + '<h3><a href="' + modelUrl(m.id) + '">' + esc(m.name) + '</a></h3><span class="small muted">' + esc(m.provider) + '</span><div class="tag-row" style="margin-top:4px">' + NX.priceBadge(m.pricing) + '</div>' + (m.id === c ? '<button type="button" class="btn btn-ghost btn-sm compare-remove" data-remove-third>' + icon('x', 'icon icon-sm') + ' Remove</button>' : '') + '</div></th>').join('') + '</tr>';
      const body = rows.map((row) => '<tr><th scope="row">' + row[0] + '</th>' + models.map((m) => '<td>' + row[1](m) + '</td>').join('') + '</tr>').join('');
      out.innerHTML = '<p class="compare-mobile-hint">' + icon('arrow-right', 'icon icon-sm') + ' Swipe the table sideways to see every model. Or rotate your device.</p><div class="compare-table-wrap"><table class="compare-table"><caption class="sr-only">Comparison of ' + esc(models.map((m) => m.name).join(', ')) + '</caption><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
    }

    renderComparison();
    document.getElementById('compareA').addEventListener('change', (e) => { a = e.target.value; renderComparison(); });
    document.getElementById('compareB').addEventListener('change', (e) => { b = e.target.value; renderComparison(); });
    document.getElementById('compareC').addEventListener('change', (e) => { c = e.target.value; renderComparison(); });
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-remove-third]')) { c = ''; document.getElementById('compareC').value = ''; renderComparison(); }
    });
    updateMeta('Compare AI models side by side — NEXORA AI', 'Compare AI tools by purpose, features, pricing label, free plan, platforms, strengths and limitations.');
  }

  /* ====================================================================== */
  /* Resources and articles                                                 */
  /* ====================================================================== */
  function initResources() {
    const d = data();
    const cats = ['All'].concat(Array.from(new Set(d.articles.map((a) => a.category))));
    const validCat = (v) => (cats.includes(v) ? v : 'All');
    const state = { q: NX.param('q') || '', category: validCat(NX.param('category') || 'All'), visible: 6 };

    root.classList.remove('page-loading');
    root.innerHTML = '<div class="container">' +
      '<div class="page-head">' +
        '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Resources</span></nav>' +
        '<span class="eyebrow">Resources and blog</span><h1>Ideas you can put to work.</h1>' +
        '<p class="lead">AI news, practical tutorials, tool reviews, comparisons and beginner guides. Written and edited by people, with sources and dates attached.</p>' +
      '</div>' +
      '<div id="featuredHost"></div>' +
      '<form class="filter-panel" id="resourceFilter" role="search" aria-label="Filter articles" onsubmit="return false">' +
        '<div class="filter-row"><div class="input-wrap"><label class="sr-only" for="articleSearch">Search articles</label>' + icon('search') + '<input class="input" id="articleSearch" type="search" placeholder="Search articles, topics or tools…" value="' + esc(state.q) + '" autocomplete="off"></div>' +
        '<button type="submit" class="sr-only">Search</button></div>' +
        '<div class="chip-row scroll" id="articleChips" role="group" aria-label="Filter by article category"></div>' +
      '</form>' +
      '<div id="articleResults" aria-live="polite"></div>' +
    '</div>';
    updateMeta('Resources and blog — NEXORA AI', 'AI news, tutorials, tool reviews, comparisons and beginner guides from the NEXORA editorial desk.');

    function filtered() {
      const q = state.q.trim().toLowerCase();
      return d.articles.slice().filter((a) => {
        if (state.category !== 'All' && a.category !== state.category) return false;
        if (!q) return true;
        const hay = [a.title, a.category, a.excerpt, a.author, a.body].join(' ').toLowerCase();
        return q.split(/\s+/).every((t) => hay.indexOf(t) !== -1);
      }).sort(byDateDesc);
    }
    function drawChips() {
      document.getElementById('articleChips').innerHTML = cats.map((c) => '<button type="button" class="filter-chip" data-article-cat="' + esc(c) + '" aria-pressed="' + (state.category === c) + '">' + esc(c) + ' <span class="count">' + (c === 'All' ? d.articles.length : d.articles.filter((a) => a.category === c).length) + '</span></button>').join('');
    }
    function drawFeatured() {
      const host = document.getElementById('featuredHost');
      const feat = d.articles.filter((a) => a.featured).sort(byDateDesc)[0];
      if (!feat || state.q || state.category !== 'All') { host.innerHTML = ''; return; }
      host.innerHTML = '<article class="featured-article reveal">' +
        '<a class="article-cover" href="' + articleUrl(feat.slug) + '" aria-label="Read ' + esc(feat.title) + '"><img src="' + esc(feat.cover) + '" alt="' + esc('Cover illustration for ' + feat.title) + '" width="1184" height="888"></a>' +
        '<div><span class="badge featured-badge" style="background:var(--lime);color:var(--navy);border-color:transparent">Featured · ' + esc(feat.category) + '</span>' +
        '<h2><a href="' + articleUrl(feat.slug) + '">' + esc(feat.title) + '</a></h2><p>' + esc(feat.excerpt) + '</p>' +
        '<div class="article-meta" style="margin-bottom:16px"><span>' + esc(feat.author) + '</span><span class="sep"></span><span>' + esc(NX.formatDate(feat.date)) + '</span><span class="sep"></span><span>' + esc(feat.readTime) + ' read</span></div>' +
        '<span class="link-arrow">Read the feature' + icon('arrow-right', 'icon icon-sm') + '</span></div></article>';
    }
    function drawResults() {
      const host = document.getElementById('articleResults');
      const list = filtered();
      const shown = list.slice(0, state.visible);
      let html = '<div class="results-bar"><span>Showing <strong>' + shown.length + '</strong> of <strong>' + list.length + '</strong> article' + (list.length === 1 ? '' : 's') + (state.q ? ' for “' + esc(state.q.trim()) + '”' : '') + (state.category !== 'All' ? ' in ' + esc(state.category) : '') + '</span>' + (state.q || state.category !== 'All' ? '<button type="button" class="btn btn-ghost btn-sm" data-clear-article-filters>Clear filters ' + icon('x', 'icon icon-sm') + '</button>' : '<span class="small">Newest first</span>') + '</div>';
      if (!list.length) {
        html += '<div class="empty-state"><span class="icon-tile">' + icon('search') + '</span><h3>No articles match</h3><p>Try a different word or clear the filters to read everything in the library.</p><button type="button" class="btn btn-primary" data-clear-article-filters>Clear filters</button></div>';
      } else {
        html += '<div class="article-grid">' + shown.map((a, i) => articleCard(a, i)).join('') + '</div>';
        if (list.length > shown.length) html += '<div class="load-wrap"><button type="button" class="btn btn-secondary btn-lg" id="loadMoreArticles">Load ' + Math.min(6, list.length - shown.length) + ' more articles ' + icon('chevron-down', 'icon icon-sm') + '</button></div>';
        else html += '<div class="load-wrap"><span class="small muted">You have reached the end of the library.</span></div>';
      }
      host.innerHTML = html;
      bindReveals(host);
    }
    drawChips(); drawFeatured(); drawResults();
    document.getElementById('articleSearch').addEventListener('input', (e) => { state.q = e.target.value; state.visible = 6; drawFeatured(); drawResults(); });
    document.getElementById('articleChips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-article-cat]'); if (!chip) return;
      state.category = chip.getAttribute('data-article-cat'); state.visible = 6; drawChips(); drawFeatured(); drawResults();
    });
    root.addEventListener('click', (e) => {
      if (e.target.closest('#loadMoreArticles')) { state.visible += 6; drawResults(); }
      if (e.target.closest('[data-clear-article-filters]')) {
        state.q = ''; state.category = 'All'; state.visible = 6; document.getElementById('articleSearch').value = '';
        drawChips(); drawFeatured(); drawResults();
      }
    });
  }

  function initArticleDetail() {
    const d = data();
    const a = d.articles.find((x) => x.slug === NX.param('slug'));
    root.classList.remove('page-loading');
    if (!a) { renderNotFound('We could not find that article. Browse the resources library for the latest guides and reviews.'); return; }
    updateMeta(a.title + ' — NEXORA AI ' + a.category, a.excerpt);
    const parsed = NX.parseBody(a.body);
    const toc = parsed.headings.filter((h) => h.level === 2).slice(0, 8);
    let related = d.articles.filter((x) => x.slug !== a.slug && x.category === a.category).sort(byDateDesc);
    d.articles.filter((x) => x.slug !== a.slug && x.category !== a.category).sort(byDateDesc).forEach((x) => { if (related.length < 3) related.push(x); });
    related = related.slice(0, 3);
    root.innerHTML = '<div class="reading-progress" id="readingProgress" aria-hidden="true"></div>' +
      '<div class="container">' +
        '<nav class="breadcrumb" aria-label="Breadcrumb" style="padding-top:24px"><a href="/">Home</a><span aria-hidden="true">/</span><a href="' + URLS.resources + '">Resources</a><span aria-hidden="true">/</span><a href="' + URLS.resources + '?category=' + encodeURIComponent(a.category) + '">' + esc(a.category) + '</a><span aria-hidden="true">/</span><span aria-current="page">Article</span></nav>' +
        '<header class="article-head">' +
          '<span class="badge badge-lime">' + esc(a.category) + '</span>' +
          '<h1>' + esc(a.title) + '</h1>' +
          '<p class="lead">' + esc(a.excerpt) + '</p>' +
          '<div class="article-meta"><span>' + esc(a.author) + '</span><span class="sep"></span><span>' + esc(NX.formatDate(a.date)) + '</span><span class="sep"></span><span>' + esc(a.readTime) + ' read</span><span class="sep"></span><span class="badge badge-outline">Editorial</span></div>' +
        '</header>' +
        '<div class="article-hero"><img src="' + esc(a.cover) + '" alt="' + esc('Cover illustration for ' + a.title) + '" width="1184" height="888"></div>' +
        '<div class="article-layout">' +
          '<div class="article-body">' +
            '<div class="prose">' + parsed.html + '</div>' +
            '<div class="disclosure-box">' + icon('info', 'icon icon-sm') + '<span><strong>Editorial note:</strong> This article is NEXORA editorial content. Product facts and links were checked on ' + esc(NX.formatDate(d.verifiedOn)) + ' unless stated otherwise. Plans and features change, so confirm details with each provider.</span></div>' +
            '<div class="article-footer"><a class="link-arrow" href="' + URLS.resources + '">' + icon('arrow-left', 'icon icon-sm') + ' All resources</a><button type="button" class="btn btn-secondary btn-sm" data-copy-link>' + icon('link', 'icon icon-sm') + ' Copy link</button></div>' +
          '</div>' +
          '<aside class="article-aside" aria-label="Article sidebar">' +
            (toc.length ? '<div class="aside-card"><h4>In this article</h4><nav class="toc" aria-label="Table of contents">' + toc.map((h) => '<a href="#' + esc(h.id) + '">' + esc(h.text) + '</a>').join('') + '</nav></div>' : '') +
            '<div class="aside-card"><h4>About this article</h4><p>Category: <strong>' + esc(a.category) + '</strong><br>Published: ' + esc(NX.formatDate(a.date)) + '<br>Reading time: ' + esc(a.readTime) + '<br>Author: ' + esc(a.author) + '</p></div>' +
            '<div class="aside-card"><h4>Explore the directory</h4><p>See verified pricing labels and official links for ' + d.models.length + ' AI tools.</p><div style="margin-top:10px"><a class="link-arrow small" href="' + URLS.models + '">Explore AI models' + icon('arrow-right', 'icon icon-sm') + '</a></div></div>' +
          '</aside>' +
        '</div>' +
        '<section class="section-tight" aria-labelledby="relatedArticlesTitle"><div class="mini-section-title"><h2 id="relatedArticlesTitle">Related articles</h2><a class="link-arrow" href="' + URLS.resources + '">All resources' + icon('arrow-right', 'icon icon-sm') + '</a></div><div class="article-grid">' + related.map((r, i) => articleCard(r, i)).join('') + '</div></section>' +
      '</div>';

    const progress = document.getElementById('readingProgress');
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const pct = max > 0 ? Math.min(100, Math.max(0, (window.scrollY / max) * 100)) : 0;
      progress.style.width = pct + '%';
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    const copyBtn = root.querySelector('[data-copy-link]');
    if (copyBtn) {
      copyBtn.addEventListener('click', () => {
        const url = window.location.href;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(url).then(() => NX.toast('Article link copied'), () => NX.toast('Copy the link from your address bar'));
        } else { NX.toast('Copy the link from your address bar'); }
      });
    }
  }

  /* ====================================================================== */
  /* About                                                                  */
  /* ====================================================================== */
  function renderAbout() {
    const d = data();
    const values = [
      ['sparkles', 'Useful before impressive', 'A tool earns a place here when it helps with real work. A flashy demo with no clear job does not.'],
      ['shield', 'Label what is verified', 'Official facts and editorial opinion sit in separate rows. When we cannot verify a claim, we say so instead of filling the gap.'],
      ['layers', 'Show the method', 'Our experiments publish the brief, the steps and the limits. A result without a method is just a screenshot.'],
      ['eye', 'No invented numbers', 'We do not publish made-up ratings, user counts, prices or client results. Third-party prices stay on the provider’s site.'],
      ['pen', 'A human edit, always', 'AI helps with research and first drafts. A person checks facts, tone, rights and accessibility before anything is published.'],
      ['settings', 'Built to be maintained', 'The catalog has one data layer and an admin prototype, so a real database can replace local storage without a rebuild.']
    ];
    root.classList.remove('page-loading');
    root.innerHTML = '<div class="container">' +
      '<div class="about-hero">' +
        '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">About</span></nav>' +
        '<div class="about-split">' +
          '<div><span class="eyebrow">About NEXORA AI</span><h1>A clearer way to find your way around AI.</h1>' +
            '<p class="lead" style="margin-top:20px">NEXORA AI brings AI models, recorded experiments, practical services and plain-English guides together in one place.</p>' +
            '<p style="margin-top:16px;color:var(--muted);line-height:1.75">The goal is simple: help people discover tools, understand how they work and decide what to do next — without hype, hidden sponsorships or invented facts.</p>' +
            '<div class="btn-row" style="margin-top:26px"><a class="btn btn-primary btn-lg" href="' + URLS.models + '">Explore AI models' + icon('arrow-right', 'icon icon-sm') + '</a><a class="btn btn-secondary btn-lg" href="#how-we-label">How we label content</a></div>' +
          '</div>' +
          '<div class="about-visual"><img src="/assets/images/cover-landscape.jpg" alt="Editorial 3D illustration of stacked navy, ivory and lime blocks on a warm ivory background" width="1184" height="888" loading="lazy"></div>' +
        '</div>' +
        '<div class="stat-row">' +
          '<div class="stat-card"><strong>' + d.models.length + '</strong><span>AI tools in the directory</span></div>' +
          '<div class="stat-card"><strong>' + d.categories.length + '</strong><span>categories, from image to business AI</span></div>' +
          '<div class="stat-card"><strong>' + d.experiments.length + '</strong><span>recorded experiments with steps</span></div>' +
          '<div class="stat-card"><strong>0</strong><span>paid placements in this prototype</span></div>' +
        '</div>' +
      '</div>' +

      '<section class="section" aria-labelledby="valuesTitle">' +
        sectionHead('What we stand for', '<span id="valuesTitle">Six rules we hold ourselves to.</span>', 'They shape what we publish, what we refuse to publish and how we describe the work.', 'Read our reviews', URLS.models) +
        '<div class="value-grid">' + values.map((v, i) => '<article class="value-card reveal' + (i ? ' reveal-delay-' + Math.min(i % 3, 3) : '') + '"><span class="icon-tile lime">' + icon(v[0]) + '</span><h3>' + v[1] + '</h3><p>' + v[2] + '</p></article>').join('') + '</div>' +
      '</section>' +

      '<section class="section section-soft" id="how-we-label" style="scroll-margin-top:90px" aria-labelledby="labelTitle">' +
        '<div class="container">' +
          sectionHead('How we label content', '<span id="labelTitle">Verified facts look different from opinions.</span>', 'You should never have to guess whether a statement came from an official page or from an editor’s judgement. These are the four labels used across the site.') +
          '<div class="check-table-wrap reveal"><table class="check-table"><caption class="sr-only">NEXORA AI content labels and what they mean</caption><thead><tr><th scope="col">Label</th><th scope="col">What it means</th><th scope="col">Where you see it</th></tr></thead><tbody>' +
            '<tr><td>' + icon('shield', 'icon icon-sm') + ' Verified</td><td>Checked against the provider’s official website or documentation on the date shown. On model pages that date is ' + esc(NX.formatDate(d.verifiedOn)) + '.</td><td>Official link, pricing label, free plan, features, platforms, official limits.</td></tr>' +
            '<tr><td>' + icon('sparkles', 'icon icon-sm') + ' Editorial</td><td>The NEXORA team’s judgement. Useful for a shortlist, not a substitute for testing the tool with your own brief.</td><td>Strengths, “best for”, editor’s note, article analysis, popularity order.</td></tr>' +
            '<tr><td>' + icon('play', 'icon icon-sm') + ' Recorded demo</td><td>A walkthrough or static sample, not a live model. The page states exactly what was recorded and what was made for the prototype.</td><td>Experiments and their images, sliders, storyboard frames, code samples and browser voice previews.</td></tr>' +
            '<tr><td>' + icon('lock', 'icon icon-sm') + ' Prototype</td><td>Data saved in this browser only. It is not shared, not secure authentication and not delivered to a team.</td><td>Contact requests, newsletter signups, favorites, admin edits and service prices edited in Admin.</td></tr>' +
          '</tbody></table></div>' +
          '<div class="notice notice-lime" style="margin-top:18px">' + icon('info', 'icon icon-sm') + '<span><strong>Sponsorship and affiliate policy:</strong> this prototype contains no sponsored placements or affiliate links. If either is added, it will be labelled on the card and detail page, and it will never change a verified fact.</span></div>' +
        '</div>' +
      '</section>' +

      '<section class="section" aria-labelledby="roadmapTitle">' +
        '<div class="container">' +
          sectionHead('Roadmap and limits', '<span id="roadmapTitle">What works today. What needs a backend.</span>', 'This first version is a complete front end with a local admin prototype. Here is an honest split between what works now and what a production launch still needs.') +
          '<div class="roadmap">' +
            '<article class="roadmap-card reveal"><span class="badge badge-lime">Working in this version</span><h3>Everything a visitor can use now</h3><p>Directory search, category and pricing filters, sorting and load more; model detail pages; compare up to three tools; favorites and recently viewed; dark and light themes; recorded experiments; resource search; contact and service request validation; admin CRUD with preview, search and export.</p></article>' +
            '<article class="roadmap-card reveal reveal-delay-1"><span class="badge badge-warn">Needs a backend</span><h3>Before you collect real customer data</h3><p>Server-side admin sign-in and roles, a shared database, email delivery for forms and newsletters, rate limiting and spam protection, file uploads, and multi-device sync. LocalStorage is not secure authentication or shared storage.</p></article>' +
            '<article class="roadmap-card reveal reveal-delay-2"><span class="badge badge-outline">Planned direction</span><h3>Next improvements</h3><p>Arabic interface support with right-to-left layout, a real review workflow with review dates, saved comparisons, richer experiment media, and optional live demonstrations only where official provider APIs allow them.</p></article>' +
          '</div>' +
        '</div>' +
      '</section>' +

      '<section class="section band-dark" aria-labelledby="aboutCtaTitle">' +
        '<div class="container" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:24px">' +
          '<div style="max-width:640px"><span class="eyebrow">Talk to us</span><h2 id="aboutCtaTitle">Found a tool we should review?</h2><p class="lead" style="margin-top:12px">Tell us what to test, or bring us a real project. We answer every legitimate request.</p></div>' +
          '<div class="btn-row"><a class="btn btn-lime btn-lg" href="' + URLS.contact + '">Contact NEXORA AI' + icon('arrow-right', 'icon icon-sm') + '</a><a class="btn btn-outline-light btn-lg" href="' + URLS.services + '">See services</a></div>' +
        '</div>' +
      '</section>' +
    '</div>';
    updateMeta('About NEXORA AI — Discover. Experiment. Create.', 'Learn how NEXORA AI reviews tools, labels verified facts and editorial opinion, and what needs a backend for production.');
  }

  /* ====================================================================== */
  /* Contact                                                                */
  /* ====================================================================== */
  function initContact() {
    const d = data();
    const wanted = NX.param('service');
    const presetId = d.services.some((s) => s.id === wanted) ? wanted : '';
    root.classList.remove('page-loading');
    root.innerHTML = '<div class="container">' +
      '<div class="page-head">' +
        '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Contact</span></nav>' +
        '<span class="eyebrow">Contact</span><h1>Start a conversation.</h1>' +
        '<p class="lead">Request a service, ask about a tool or tell us what is missing from the directory. Use the form below and we will route it to the right place.</p>' +
      '</div>' +
      '<div class="contact-layout">' +
        '<div class="contact-card" id="request" data-request-wrap data-service="' + esc(presetId) + '" style="scroll-margin-top:96px">' + requestFormHtml(d, { service: presetId }) + '</div>' +
        '<aside class="contact-aside">' +
          '<div class="contact-info"><span class="icon-tile lime" style="margin-bottom:12px">' + icon('mail') + '</span><h3>Email</h3><p><strong><a href="mailto:' + esc(d.settings.contactEmail) + '">' + esc(d.settings.contactEmail) + '</a></strong> is the NEXORA AI company inbox. The contact form in this prototype saves requests in this browser only until email delivery is connected.</p></div>' +
          '<div class="contact-info"><h3>Response time</h3><p>' + esc(d.settings.replyNote || 'We reply within two business days.') + '</p></div>' +
          '<div class="contact-info"><h3>Common questions</h3><div class="faq-mini">' +
            '<details><summary>Is this form live?</summary><p>No. It validates your message and saves it in this browser so you can test the Admin workflow. No email is sent and nothing leaves your device.</p></details>' +
            '<details><summary>How do I request a specific service?</summary><p>Use the Service type list, or choose “Request service” on a service card. We pre-select that service for you.</p></details>' +
            '<details><summary>Can I ask for a tool review?</summary><p>Yes. Choose a subject like “Review suggestion”, pick the closest service and include the official link in your message.</p></details>' +
            '<details><summary>Do you offer custom prices?</summary><p>Yes. The published starting price is a floor for the smallest sensible scope. After a short brief we confirm a fixed price in writing.</p></details>' +
          '</div></div>' +
        '</aside>' +
      '</div>' +
    '</div>';
    updateMeta('Contact — NEXORA AI', 'Request an AI service, suggest a tool for review or ask a question. Prototype form saves locally until a backend is connected.');
  }

  /* ====================================================================== */
  /* Privacy                                                                */
  /* ====================================================================== */
  function renderPrivacy() {
    const tpl = document.getElementById('privacyTemplate');
    root.innerHTML = tpl ? tpl.innerHTML : '';
    root.classList.remove('page-loading');
    updateMeta('Privacy Policy — NEXORA AI', 'How the NEXORA AI prototype handles data: what stays in your browser, what is not collected, and what changes when a backend is connected.');
    bindReveals(root);
  }

  /* ====================================================================== */
  /* Saved models                                                           */
  /* ====================================================================== */
  function initSaved() {
    root.classList.remove('page-loading');
    function draw() {
      const d = data();
      const favs = Store.favorites().map((id) => d.models.find((m) => m.id === id)).filter(Boolean);
      const recent = Store.recent().map((id) => d.models.find((m) => m.id === id)).filter(Boolean);
      root.innerHTML = '<div class="container">' +
        '<div class="page-head">' +
          '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><span aria-current="page">Saved Models</span></nav>' +
          '<div class="page-head-row"><div><span class="eyebrow">Your library</span><h1>Saved models.</h1><p class="lead">Your favorites and recently viewed tools are stored in this browser only. Clear your browser data and they will reset.</p></div><div class="page-head-actions"><a class="btn btn-secondary" href="' + URLS.models + '">' + icon('grid', 'icon icon-sm') + ' Explore all models</a></div></div>' +
        '</div>' +
        '<section aria-labelledby="favoritesTitle"><div class="mini-section-title"><h2 id="favoritesTitle">Favorites <span class="muted" style="font-weight:500">(' + favs.length + ')</span></h2></div>' +
          (favs.length ? '<div class="model-grid cols-3">' + favs.map((m) => modelCard(m)).join('') + '</div>' : '<div class="empty-state"><span class="icon-tile">' + icon('heart') + '</span><h3>No saved models yet</h3><p>Use the heart button on any model card or detail page to keep a shortlist here for later.</p><a class="btn btn-primary" href="' + URLS.models + '">Explore AI models' + icon('arrow-right', 'icon icon-sm') + '</a></div>') +
        '</section>' +
        '<section class="section-tight" aria-labelledby="recentTitle"><div class="mini-section-title"><h2 id="recentTitle">Recently viewed</h2>' + (recent.length ? '<button type="button" class="btn btn-ghost btn-sm" data-clear-recent>' + icon('trash', 'icon icon-sm') + ' Clear history</button>' : '') + '</div>' +
          (recent.length ? '<div class="recent-grid">' + recent.map((m) => '<a class="recent-item" href="' + modelUrl(m.id) + '">' + NX.modelArt(m) + '<span style="min-width:0"><strong>' + esc(m.name) + '</strong><span>' + esc(NX.categoryLabel(m.category)) + ' · ' + esc(m.pricing) + '</span></span></a>').join('') + '</div>' : '<div class="empty-state" style="padding:28px 20px"><span class="icon-tile">' + icon('clock') + '</span><h3 style="font-size:1.1rem">Nothing viewed yet</h3><p>Open a model detail page and it will appear here for a quick return.</p></div>') +
        '</section>' +
      '</div>';
      bindReveals(root);
    }
    draw();
    window.addEventListener('nexora:favorites', draw);
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-clear-recent]')) { Store.clearRecent(); draw(); NX.toast('Recently viewed history cleared'); }
    });
    updateMeta('Saved Models — NEXORA AI', 'Your saved AI models and recently viewed tools. Stored in this browser only.');
  }

  /* ====================================================================== */
  /* Request forms (global delegation, used on Contact and Services)        */
  /* ====================================================================== */
  document.addEventListener('input', (event) => {
    const field = event.target.closest('[data-request-form] .field');
    if (field && field.classList.contains('has-error')) { field.classList.remove('has-error'); event.target.removeAttribute('aria-invalid'); }
  });
  document.addEventListener('change', (event) => {
    if (event.target && event.target.id === 'reqService') {
      const form = event.target.closest('[data-request-form]');
      const subject = form && form.querySelector('[name="subject"]');
      if (subject) {
        const value = event.target.value;
        const prefix = isAr() ? 'طلب خدمة: ' : 'Service request: ';
        if (value && (!subject.value.trim() || subject.value.indexOf('Service request:') === 0 || subject.value.indexOf('طلب خدمة:') === 0)) subject.value = prefix + value;
      }
    }
  });
  document.addEventListener('submit', async (event) => {
    const form = event.target.closest('[data-request-form]');
    if (!form) return;
    event.preventDefault();
    if (!validateRequestForm(form)) return;
    const wrap = form.closest('[data-request-wrap]');
    const btn = form.querySelector('button[type="submit"]');
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner" style="width:16px;height:16px;border-width:2px"></span> Saving request…';
    const payload = {
      name: form.elements.name.value.trim(), email: form.elements.email.value.trim(), subject: form.elements.subject.value.trim(),
      service: form.elements.service.value, message: form.elements.message.value.trim(), status: 'New'
    };
    try {
      const created = await Store.create('requests', payload);
      if (wrap) {
        const chosen = Store.snapshot().services.find((s) => s.name === payload.service);
        if (chosen) wrap.setAttribute('data-service', chosen.id);
        wrap.innerHTML = requestSuccessHtml(created);
        bindReveals(wrap);
        wrap.setAttribute('tabindex', '-1');
        wrap.focus({ preventScroll: true });
        wrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch (error) {
      btn.disabled = false; btn.innerHTML = original;
      NX.toast('The request could not be saved: ' + (error && error.message ? error.message : 'storage error'));
    }
  });
  document.addEventListener('click', (event) => {
    const again = event.target.closest('[data-request-again]');
    if (!again) return;
    const wrap = again.closest('[data-request-wrap]');
    if (!wrap) return;
    wrap.innerHTML = requestFormHtml(Store.snapshot(), { service: wrap.getAttribute('data-service') || '' });
    const first = wrap.querySelector('input');
    if (first) { first.focus({ preventScroll: true }); wrap.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
  });


  /* ====================================================================== */
  /* Boot                                                                   */
  /* ====================================================================== */
  const CONTROLLERS = {
    home: renderHome,
    models: initModels,
    model: initModelDetail,
    experiments: initExperiments,
    experiment: initExperimentDetail,
    services: initServices,
    compare: initCompare,
    resources: initResources,
    article: initArticleDetail,
    about: renderAbout,
    contact: initContact,
    privacy: renderPrivacy,
    saved: initSaved,
    studio: function () { return window.NexoraStudio && window.NexoraStudio.initStudio(); },
    assistant: function () { return window.NexoraStudio && window.NexoraStudio.initAssistant(); },
    notfound: function () { renderNotFound(''); }
  };

  function renderError(error) {
    console.error(error);
    root.classList.remove('page-loading');
    if (root) root.innerHTML = '<div class="container section"><div class="empty-state"><span class="icon-tile">' + icon('alert') + '</span><h3>This page could not load</h3><p>Reload the page and try again. If you are in private browsing, local storage may be blocked.</p><button type="button" class="btn btn-primary" onclick="window.location.reload()">Reload</button></div></div>';
  }

  async function boot() {
    try {
      await Store.init();
      document.documentElement.classList.add('js-reveal');
      injectShell();
      initShell();
      const controller = CONTROLLERS[page];
      if (controller) await controller(); else renderNotFound('');
      bindReveals(document);
      if (window.NXI18n && window.NXI18n.isAr) window.NXI18n.apply(document.body);
    } catch (error) { renderError(error); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
