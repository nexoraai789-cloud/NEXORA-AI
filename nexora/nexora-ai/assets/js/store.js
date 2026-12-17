/*
  NEXORA AI — data access layer (LocalStorage prototype adapter)
  ---------------------------------------------------------------------------
  Every page and the admin dashboard talk to NexoraStore, never to
  localStorage directly. The public methods are async so a real backend can
  replace the LocalAdapter later without a rewrite of the UI.

  Future backend outline (Supabase example):
    - Auth: server-verified sessions; never store admin passwords in JS.
    - Tables: categories, models, experiments, services, articles, requests,
      settings. Row Level Security: public SELECT on published rows, writes
      only for authenticated admins, inserts for contact requests.
    - Replace LocalAdapter methods with supabase.from(...) queries and keep
      the same return shapes used here.

  LocalStorage is NOT secure authentication and NOT shared storage. Data
  saved here stays in this browser profile only.
*/
(function () {
  'use strict';

  const KEYS = {
    content: 'nexora.content.v1',
    favorites: 'nexora.favorites.v1',
    recent: 'nexora.recent.v1',
    theme: 'nexora.theme.v1',
    newsletter: 'nexora.newsletter.v1'
  };
  const RESOURCES = ['models', 'categories', 'experiments', 'services', 'articles', 'requests'];
  const clone = (value) => JSON.parse(JSON.stringify(value));

  function seedContent() {
    const base = clone(Object.assign({}, window.NEXORA_SEED_CORE, window.NEXORA_SEED_CONTENT));
    return window.NXI18n ? window.NXI18n.localizeContent(base) : base;
  }
  function localized(value) {
    return window.NXI18n ? window.NXI18n.localizeContent(value) : value;
  }

  // Memory fallback keeps the UI usable when storage is blocked (for example,
  // some private-browsing modes). Data then lasts only for the open tab.
  const memory = {};
  function readRaw(key) {
    try {
      const value = window.localStorage.getItem(key);
      return value === null ? (key in memory ? memory[key] : null) : value;
    } catch (error) {
      return key in memory ? memory[key] : null;
    }
  }
  function writeRaw(key, value) {
    memory[key] = value;
    try { window.localStorage.setItem(key, value); return true; } catch (error) { return false; }
  }
  function removeRaw(key) {
    delete memory[key];
    try { window.localStorage.removeItem(key); } catch (error) { /* ignore */ }
  }
  function readJSON(key, fallback) {
    const raw = readRaw(key);
    if (raw === null) return fallback;
    try { return JSON.parse(raw); } catch (error) { return fallback; }
  }

  function normalizeContent(data) {
    const base = seedContent();
    const source = data && typeof data === 'object' ? data : {};
    const out = Object.assign({}, base, source);
    out.settings = Object.assign({}, base.settings, source.settings || {});
    out.providers = Object.assign({}, base.providers, source.providers || {});
    RESOURCES.forEach((name) => {
      out[name] = Array.isArray(source[name]) ? source[name] : base[name];
    });
    out.version = 1;
    return out;
  }

  function loadContent() {
    const raw = readRaw(KEYS.content);
    if (!raw) return seedContent();
    try { return normalizeContent(JSON.parse(raw)); } catch (error) { return seedContent(); }
  }

  let content = loadContent();

  function persist() {
    writeRaw(KEYS.content, JSON.stringify(content));
    window.dispatchEvent(new CustomEvent('nexora:content', { detail: { resource: 'all' } }));
  }

  function slugify(text) {
    return String(text || '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item';
  }

  function uniqueId(resource, wanted, ignoreId) {
    const list = content[resource] || [];
    let base = slugify(wanted || 'item');
    let id = base;
    let n = 2;
    while (list.some((item) => item.id === id && item.id !== ignoreId)) {
      id = base + '-' + n;
      n += 1;
    }
    return id;
  }

  function cleanRecord(resource, input, existing) {
    const now = new Date().toISOString();
    const base = existing ? clone(existing) : {};
    const next = Object.assign(base, input);
    if (!next.id) next.id = uniqueId(resource, next.name || next.title || next.slug || 'item');
    if (resource === 'requests') {
      if (!next.id || !/^NX-/.test(next.id)) next.id = 'NX-' + Date.now().toString(36).toUpperCase();
      next.createdAt = next.createdAt || now;
      next.status = next.status || 'New';
    }
    if (resource === 'articles') {
      next.slug = slugify(next.slug || next.title || 'article');
      if (!existing || existing.slug !== next.slug) {
        let baseSlug = next.slug;
        let n = 2;
        while (content.articles.some((a) => a.slug === next.slug && a.id !== next.id && a.slug !== existing?.slug)) {
          next.slug = baseSlug + '-' + n;
          n += 1;
        }
      }
    }
    next.updatedAt = now;
    return next;
  }

  // Reserved for future server-side validation and publishing workflows.
  function validateRecord(resource, record) {
    const errors = [];
    if (!record.id) errors.push('An id is required.');
    if (resource === 'models') {
      if (!record.name) errors.push('Model name is required.');
      if (!record.category) errors.push('Category is required.');
      if (!record.pricing) errors.push('Pricing label is required.');
    }
    if (resource === 'categories' && !record.name) errors.push('Category name is required.');
    if (resource === 'services') {
      if (!record.name) errors.push('Service name is required.');
      if (record.startingPrice === '' || record.startingPrice === null || Number.isNaN(Number(record.startingPrice))) {
        errors.push('Starting price must be a number (use 0 for “on request”).');
      }
    }
    if (resource === 'experiments' && !record.title) errors.push('Experiment title is required.');
    if (resource === 'articles') {
      if (!record.title) errors.push('Article title is required.');
      if (!record.body) errors.push('Article body is required.');
    }
    return errors;
  }

  const listeners = new Set();
  function emit(resource) {
    listeners.forEach((fn) => { try { fn(resource); } catch (error) { /* ignore listener errors */ } });
    window.dispatchEvent(new CustomEvent('nexora:content', { detail: { resource: resource } }));
  }

  const LocalAdapter = {
    async init() { content = loadContent(); return true; },
    async exportAll() { return clone(content); },
    async importAll(data) { content = normalizeContent(data); persist(); return clone(content); },
    async reset() { content = seedContent(); removeRaw(KEYS.content); emit('all'); return clone(content); },
    async list(resource) {
      if (resource === 'settings') return clone(content.settings);
      if (!RESOURCES.includes(resource)) throw new Error('Unknown resource: ' + resource);
      return clone(content[resource]);
    },
    async get(resource, id) {
      if (resource === 'settings') return clone(content.settings);
      const list = await this.list(resource);
      if (resource === 'articles') return list.find((item) => item.slug === id || item.id === id) || null;
      return list.find((item) => item.id === id) || null;
    },
    async create(resource, input) {
      if (!RESOURCES.includes(resource)) throw new Error('Unknown resource: ' + resource);
      const record = cleanRecord(resource, input || {}, null);
      const errors = validateRecord(resource, record);
      if (errors.length) throw new Error(errors.join(' '));
      content[resource].unshift(record);
      persist(); emit(resource);
      return clone(record);
    },
    async update(resource, id, patch) {
      if (!RESOURCES.includes(resource)) throw new Error('Unknown resource: ' + resource);
      const list = content[resource];
      const index = list.findIndex((item) => item.id === id);
      if (index === -1) throw new Error('Record not found.');
      const merged = Object.assign({}, list[index], patch);
      const record = cleanRecord(resource, merged, list[index]);
      const errors = validateRecord(resource, record);
      if (errors.length) throw new Error(errors.join(' '));
      list[index] = record;
      persist(); emit(resource);
      return clone(record);
    },
    async remove(resource, id) {
      if (!RESOURCES.includes(resource)) throw new Error('Unknown resource: ' + resource);
      if (resource === 'categories') {
        const inUse = content.models.filter((m) => m.category === id).length;
        if (inUse) throw new Error('This category is used by ' + inUse + ' model' + (inUse === 1 ? '' : 's') + '. Move those models first.');
      }
      const before = content[resource].length;
      content[resource] = content[resource].filter((item) => item.id !== id);
      if (content[resource].length === before) throw new Error('Record not found.');
      persist(); emit(resource);
      return true;
    },
    async updateSettings(patch) {
      content.settings = Object.assign({}, content.settings, patch || {});
      persist(); emit('settings');
      return clone(content.settings);
    }
  };

  /* ----------------------------- favorites ----------------------------- */
  function favorites() {
    const list = readJSON(KEYS.favorites, []);
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
  }
  function saveFavorites(list) {
    writeRaw(KEYS.favorites, JSON.stringify(Array.from(new Set(list))));
    window.dispatchEvent(new CustomEvent('nexora:favorites'));
  }
  function isFavorite(id) { return favorites().includes(id); }
  function toggleFavorite(id) {
    const list = favorites();
    const at = list.indexOf(id);
    if (at === -1) list.push(id); else list.splice(at, 1);
    saveFavorites(list);
    return at === -1;
  }

  /* --------------------------- recently viewed --------------------------- */
  function recent() {
    const list = readJSON(KEYS.recent, []);
    return Array.isArray(list) ? list.filter((x) => typeof x === 'string') : [];
  }
  function addRecent(id) {
    const list = recent().filter((x) => x !== id);
    list.unshift(id);
    writeRaw(KEYS.recent, JSON.stringify(list.slice(0, 8)));
  }
  function clearRecent() { removeRaw(KEYS.recent); window.dispatchEvent(new CustomEvent('nexora:recent')); }

  /* ------------------------------- theme -------------------------------- */
  function preferredTheme() {
    const saved = readRaw(KEYS.theme);
    if (saved === 'light' || saved === 'dark') return saved;
    const fallback = content.settings.defaultTheme === 'dark' ? 'dark' : 'light';
    return fallback;
  }
  function applyTheme(theme) {
    const value = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', value);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', value === 'dark' ? '#0B111D' : '#F2F0E9');
    window.dispatchEvent(new CustomEvent('nexora:theme', { detail: { theme: value } }));
    return value;
  }
  function setTheme(theme) { const value = applyTheme(theme); writeRaw(KEYS.theme, value); return value; }
  function toggleTheme() { return setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'); }

  /* ----------------------------- newsletter ----------------------------- */
  function saveNewsletter(email) {
    const list = readJSON(KEYS.newsletter, []);
    const clean = Array.isArray(list) ? list : [];
    if (!clean.some((item) => item.email === email)) clean.push({ email: email, savedAt: new Date().toISOString() });
    writeRaw(KEYS.newsletter, JSON.stringify(clean));
  }

  window.NexoraStore = {
    adapterName: 'local',
    keys: KEYS,
    init: () => LocalAdapter.init(),
    list: (resource) => LocalAdapter.list(resource),
    get: (resource, id) => LocalAdapter.get(resource, id),
    create: (resource, input) => LocalAdapter.create(resource, input),
    update: (resource, id, patch) => LocalAdapter.update(resource, id, patch),
    remove: (resource, id) => LocalAdapter.remove(resource, id),
    updateSettings: (patch) => LocalAdapter.updateSettings(patch),
    exportAll: () => LocalAdapter.exportAll(),
    importAll: (data) => LocalAdapter.importAll(data),
    reset: () => LocalAdapter.reset(),
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },
    // Synchronous helpers for rendering. They read the in-memory catalog,
    // which is refreshed after every admin write.
    snapshot() { return localized(clone(content)); },
    settings() { return localized({ settings: clone(content.settings) }).settings; },
    categories() { return localized({ categories: clone(content.categories) }).categories; },
    categoryName(id) { const list = localized({ categories: clone(content.categories) }).categories; const c = list.find((x) => x.id === id); return c ? c.name : id; },
    categoryIcon(id) { const c = content.categories.find((x) => x.id === id); return c ? c.icon : 'grid'; },
    providerInfo(name) { const list = localized(clone(content)); return (list.providers && list.providers[name]) || (window.NXI18n && window.NXI18n.isAr ? 'تفاصيل المزوّد غير مدرجة في هذه النسخة التجريبية.' : 'Provider details are not listed in this prototype.'); },
    // Profile helpers
    isFavorite, toggleFavorite, favorites,
    recent, addRecent, clearRecent,
    preferredTheme, applyTheme, setTheme, toggleTheme,
    saveNewsletter
  };

  // Sync the dark/light choice before first paint when possible.
  try { document.documentElement.setAttribute('data-theme', preferredTheme()); } catch (error) { /* ignore */ }
})();
