/*
  NEXORA AI — shared UI helpers (window.NX)
  No dependencies. Works in the public pages and in /admin.
*/
(function () {
  'use strict';

  const ICONS = {
    search: '<circle cx="11" cy="11" r="7"/><path d="M16.5 16.5L21 21"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.42 1.42M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.42 1.42"/>',
    moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    'arrow-up-right': '<path d="M7 17L17 7M8 7h9v9"/>',
    'arrow-down': '<path d="M12 5v14M6 13l6 6 6-6"/>',
    'chevron-down': '<path d="M6 9l6 6 6-6"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    image: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="8.5" cy="9.5" r="1.5"/><path d="M21 15l-5-5L5 20"/>',
    video: '<rect x="2" y="5" width="14" height="14" rx="3"/><path d="M16 10l6-3v10l-6-3"/>',
    chat: '<path d="M21 12a8 8 0 0 1-8 8H5l-4 2 2-6a8 8 0 0 1 6-11h4a8 8 0 0 1 8 7z"/><path d="M8 11h8M8 15h5"/>',
    wave: '<path d="M2 12h2M6 8v8M10 4v16M14 7v10M18 10v4M22 12h-2"/>',
    code: '<path d="M8 6l-6 6 6 6M16 6l6 6-6 6M14 4l-4 16"/>',
    cube: '<path d="M12 2l9 5v10l-9 5-9-5V7l9-5zM3 7l9 5 9-5M12 12v10"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
    briefcase: '<rect x="2" y="7" width="20" height="14" rx="3"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 13h20"/>',
    pen: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
    sparkles: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15zM5 2l.6 1.7L7.3 4.3 5.6 4.9 5 6.6 4.4 4.9 2.7 4.3l1.7-.6L5 2z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    layers: '<path d="M12 2l10 5-10 5L2 7l10-5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
    users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
    mail: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="M22 7l-10 6L2 7"/>',
    message: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v10z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    external: '<path d="M15 3h6v6M10 14L21 3M21 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    alert: '<path d="M10.3 3.9L1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0zM12 9v4M12 17h.01"/>',
    filter: '<path d="M22 3H2l8 9.5V19l4 2v-8.5L22 3z"/>',
    trash: '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    edit: '<path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>',
    save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2zM7 3v6h10V3M7 21v-7h10v7"/>',
    upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36M21 3v6h-6"/>',
    lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    play: '<path d="M6 4l14 8-14 8V4z" fill="currentColor" stroke="none"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor" stroke="none"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    layout: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M3 9h18M9 21V9"/>',
    file: '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zM14 2v6h6M8 13h8M8 17h6"/>',
    volume: '<path d="M11 5L6 9H2v6h4l5 4V5zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2M5.5 5h13l3.5 7v7a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-7L5.5 5z"/>',
    'chevron-right': '<path d="M9 6l6 6-6 6"/>',
    star: '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1L12 2z"/>'
  };

  const CATEGORY_LABEL = {
    image: 'Image Generation', video: 'Video Generation', text: 'Text & Chat', voice: 'Voice & Audio',
    code: 'Coding AI', design: '3D & Design', productivity: 'Productivity AI', business: 'Business AI'
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#039;');
  }

  function icon(name, cls) {
    const body = ICONS[name] || ICONS.info;
    return '<svg class="icon icon-' + name + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + body + '</svg>';
  }

  function slugify(text) {
    return String(text || '').toLowerCase().trim().replace(/[^\p{L}\p{N}\s-]/gu, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '') || 'section';
  }

  function logoMark() {
    return '<svg class="mark" viewBox="0 0 104 84" role="img" aria-label="NEXORA AI mark" focusable="false">' +
      '<rect x="78" y="6" width="18" height="18" rx="5" fill="#B7D96B"/>' +
      '<path d="M12 32 C24 14 44 16 55 33 C64 47 74 53 90 36" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round"/>' +
      '<path d="M12 70 V53 C12 37 28 35 39 47 C50 60 60 74 76 72 C83 71 88 66 92 60" fill="none" stroke="#B7D96B" stroke-width="12" stroke-linecap="round"/>' +
      '</svg>';
  }

  function monogram(name) {
    const words = String(name || 'NX').replace(/[^A-Za-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
    if (!words.length) return 'Nx';
    const first = words[0][0] || 'N';
    const second = words[1] ? words[1][0] : (words[0][1] || 'x');
    return (first + second).toUpperCase().replace(/^(.)(.)$/, function (m, a, b) { return a + b.toLowerCase(); });
  }

  function categoryLabel(id) {
    try { if (window.NexoraStore) return window.NexoraStore.categoryName(id); } catch (error) { /* ignore */ }
    return CATEGORY_LABEL[id] || id;
  }

  // Original CSS cover motif used for model cards, detail previews and search.
  function modelArt(model, opts) {
    const options = opts || {};
    const cat = CATEGORY_LABEL[model.category] ? model.category : 'text';
    const label = categoryLabel(model.category);
    const shapes = '<span class="art-shape s1"></span><span class="art-shape s2"></span><span class="art-shape s3"></span><span class="art-shape s4"></span>';
    return '<div class="model-art art-' + cat + (options.large ? ' large' : '') + '" role="img" aria-label="' + esc(label) + ' cover motif for ' + esc(model.name) + '">' +
      shapes + '<span class="art-label">' + esc(label) + '</span><span class="art-mono">' + esc(monogram(model.name)) + '</span></div>';
  }

  function langCode() { return (window.NXI18n && window.NXI18n.lang) || 'en'; }

  // Editorial output-speed guide. These are plain-language estimates, not benchmarks.
  const SPEED_GUIDE = {
    image: { en: 'Usually seconds to about a minute per image (editorial estimate)', ar: 'عادة من ثوانٍ إلى نحو دقيقة لكل صورة (تقدير تحريري)' },
    video: { en: 'Usually minutes per clip; varies by length and plan (editorial estimate)', ar: 'عادة دقائق لكل مقطع؛ تختلف حسب الطول والخطة (تقدير تحريري)' },
    text: { en: 'Usually seconds for short replies; longer for deep reasoning (editorial estimate)', ar: 'عادة ثوانٍ للردود القصيرة؛ أطول للتحليل العميق (تقدير تحريري)' },
    voice: { en: 'Usually near real-time for short clips; varies by length (editorial estimate)', ar: 'عادة شبه فوري للمقاطع القصيرة؛ يختلف حسب الطول (تقدير تحريري)' },
    code: { en: 'Usually seconds to a minute per suggestion; depends on task size (editorial estimate)', ar: 'عادة من ثوانٍ إلى دقيقة لكل اقتراح؛ يعتمد على حجم المهمة (تقدير تحريري)' },
    design: { en: 'Usually under a minute for simple assets; longer for detailed meshes (editorial estimate)', ar: 'عادة أقل من دقيقة للأصول البسيطة؛ أطول للمجسمات المعقدة (تقدير تحريري)' },
    productivity: { en: 'Usually seconds to a minute per summary or draft (editorial estimate)', ar: 'عادة من ثوانٍ إلى دقيقة لكل ملخص أو مسودة (تقدير تحريري)' },
    business: { en: 'Usually seconds to a minute; depends on workflow and plan (editorial estimate)', ar: 'عادة من ثوانٍ إلى دقيقة؛ يعتمد على سير العمل والخطة (تقدير تحريري)' }
  };
  function speedGuide(category) {
    const item = SPEED_GUIDE[category] || SPEED_GUIDE.text;
    return langCode() === 'ar' ? item.ar : item.en;
  }

  function formatDate(value) {
    if (!value) return '';
    try {
      const date = /^\d{4}-\d{2}-\d{2}$/.test(String(value)) ? new Date(value + 'T00:00:00Z') : new Date(value);
      if (Number.isNaN(date.getTime())) return String(value);
      return new Intl.DateTimeFormat(langCode() === 'ar' ? 'ar' : 'en', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(date);
    } catch (error) { return String(value); }
  }

  function formatDateTime(value) {
    if (!value) return '';
    try {
      const date = new Date(value);
      if (Number.isNaN(date.getTime())) return String(value);
      return new Intl.DateTimeFormat(langCode() === 'ar' ? 'ar' : 'en', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date);
    } catch (error) { return String(value); }
  }

  function priceBadge(pricing) {
    const key = String(pricing || '').toLowerCase();
    const cls = key === 'free' ? 'free' : key === 'paid' ? 'paid' : 'freemium';
    const raw = pricing || 'Freemium';
    const label = langCode() === 'ar' ? ({ free: 'مجاني', freemium: 'مجاني جزئياً', paid: 'مدفوع' }[key] || raw) : raw;
    return '<span class="badge badge-' + cls + '" data-price="' + esc(key) + '">' + esc(label) + '</span>';
  }

  function inlineMd(text) {
    return esc(text).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
  }

  // Small markdown-like parser for article bodies and admin previews.
  function parseBody(markdown) {
    const lines = String(markdown || '').replace(/\r/g, '').split('\n');
    let html = '';
    let para = [];
    let list = [];
    let i = 0;
    const headings = [];
    const flushPara = function () { if (para.length) { html += '<p>' + inlineMd(para.join(' ')) + '</p>'; para = []; } };
    const flushList = function () { if (list.length) { html += '<ul>' + list.map(function (x) { return '<li>' + inlineMd(x) + '</li>'; }).join('') + '</ul>'; list = []; } };
    while (i < lines.length) {
      const trimmed = lines[i].trim();
      if (trimmed.indexOf('```') === 0) {
        flushPara(); flushList();
        const code = []; i += 1;
        while (i < lines.length && lines[i].trim().indexOf('```') !== 0) { code.push(lines[i]); i += 1; }
        html += '<pre><code>' + esc(code.join('\n')) + '</code></pre>';
        i += 1; continue;
      }
      if (!trimmed) { flushPara(); flushList(); i += 1; continue; }
      const h = trimmed.match(/^(#{2,3})\s+(.+)$/);
      if (h) {
        flushPara(); flushList();
        const level = h[1].length;
        const id = slugify(h[2]);
        headings.push({ id: id, text: h[2], level: level });
        html += '<h' + level + ' id="' + esc(id) + '">' + inlineMd(h[2]) + '</h' + level + '>';
        i += 1; continue;
      }
      if (trimmed.indexOf('- ') === 0) { flushPara(); list.push(trimmed.slice(2)); i += 1; continue; }
      if (trimmed.indexOf('> ') === 0) { flushPara(); flushList(); html += '<blockquote>' + inlineMd(trimmed.slice(2)) + '</blockquote>'; i += 1; continue; }
      flushList(); para.push(trimmed); i += 1;
    }
    flushPara(); flushList();
    return { html: html, headings: headings };
  }

  function toast(message) {
    let stack = document.getElementById('toastStack');
    if (!stack) {
      stack = document.createElement('div'); stack.id = 'toastStack'; stack.className = 'toast-stack'; stack.setAttribute('aria-live', 'polite');
      document.body.appendChild(stack);
    }
    const node = document.createElement('div'); node.className = 'toast';
    node.innerHTML = icon('check', 'icon-sm') + '<span>' + esc(message) + '</span>';
    stack.appendChild(node);
    window.setTimeout(function () { node.classList.add('out'); window.setTimeout(function () { node.remove(); }, 280); }, 2600);
  }

  function param(name) {
    return new URLSearchParams(window.location.search).get(name);
  }

  function digitsOnly(value) { return String(value || '').replace(/[^0-9]/g, ''); }

  window.NX = {
    esc: esc, icon: icon, slugify: slugify, logoMark: logoMark, monogram: monogram,
    modelArt: modelArt, categoryLabel: categoryLabel, formatDate: formatDate, formatDateTime: formatDateTime,
    priceBadge: priceBadge, parseBody: parseBody, toast: toast, param: param, speedGuide: speedGuide, langCode: langCode,
    ICONS: ICONS, CATEGORY_LABEL: CATEGORY_LABEL
  };
})();
