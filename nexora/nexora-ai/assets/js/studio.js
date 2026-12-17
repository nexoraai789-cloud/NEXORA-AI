/*
  NEXORA AI — AI Studio (window.NexoraStudio)
  Public builder, public shared-assistant page and the owner-only admin page.
  The test area calls the secure /api/chat endpoint when the server has an AI
  key. It keeps the local demo reply as an always-available fallback.
*/
(function () {
  'use strict';

  const NX = window.NX;
  const Store = window.NexoraStore;
  const Cloud = window.NexoraCloud;
  const AI = window.NexoraAI || null;
  const root = document.getElementById('pageRoot');
  const e = NX ? NX.esc : (v) => String(v == null ? '' : v);
  const ic = NX ? NX.icon : () => '';
  const CFG = (window.NEXORA_CONFIG && window.NEXORA_CONFIG.studio) || {};
  const MAX_FILES = CFG.maxFiles || 5;
  const MAX_MB = CFG.maxFileSizeMB || 10;
  const ACCEPTED = CFG.acceptedExtensions || ['pdf', 'doc', 'docx', 'txt', 'md'];

  /* ---------------------------------------------------------------------- */
  /* Live AI test mode (secure server endpoint) + local demo fallback        */
  /* ---------------------------------------------------------------------- */
  let aiInfo = { configured: false, provider: '', model: '' };

  async function refreshAiInfo() {
    if (!AI) { aiInfo = { configured: false, provider: '', model: '' }; return aiInfo; }
    try { aiInfo = await AI.probe(); }
    catch (error) { aiInfo = { configured: false, provider: '', model: '' }; }
    return aiInfo;
  }

  function aiMode() {
    if (!AI || !aiInfo.configured) return 'demo';
    return AI.preferredMode() === 'demo' ? 'demo' : 'live';
  }

  function aiModeHtml() {
    const mode = aiMode();
    if (!aiInfo.configured) {
      return '<div class="studio-ai-mode" role="group" aria-label="' + e(t('Test mode', 'وضع التجربة')) + '">' +
        '<span class="studio-ai-chip is-active">' + e(t('Local demo', 'تجريبي محلي')) + '</span></div>' +
        '<p class="small muted studio-ai-note">' + e(t('Live AI is not configured on the server yet. The test uses the local demo reply.', 'الذكاء الاصطناعي المباشر غير مهيأ على الخادم بعد. تستخدم التجربة الرد التجريبي المحلي.')) + '</p>';
    }
    const liveLabel = [aiInfo.provider, aiInfo.model].filter(Boolean).join(' · ');
    const note = mode === 'live'
      ? t('Live replies come from the model connected on the NEXORA server' + (liveLabel ? ' (' + liveLabel + ')' : '') + '. Your key stays on the server.', 'تأتي الردود المباشرة من النموذج المتصل على خادم NEXORA' + (liveLabel ? ' (' + liveLabel + ')' : '') + '. يبقى مفتاحك على الخادم.')
      : t('Local demo: replies are pre-written samples that run in this browser only.', 'تجريبي محلي: الردود نماذج جاهزة تعمل في هذا المتصفح فقط.');
    return '<div class="studio-ai-mode" role="group" aria-label="' + e(t('Test mode', 'وضع التجربة')) + '">' +
      '<button type="button" class="studio-ai-chip' + (mode === 'live' ? ' is-active' : '') + '" data-ai-mode="live" aria-pressed="' + (mode === 'live') + '">' + e(t('Live AI', 'ذكاء اصطناعي مباشر')) + '</button>' +
      '<button type="button" class="studio-ai-chip' + (mode === 'demo' ? ' is-active' : '') + '" data-ai-mode="demo" aria-pressed="' + (mode === 'demo') + '">' + e(t('Local demo', 'تجريبي محلي')) + '</button>' +
      '</div><p class="small muted studio-ai-note" id="studioAiNote">' + e(note) + '</p>';
  }

  function refreshAiModeUi() {
    ['studioAiMode', 'assistantAiMode'].forEach((id) => {
      const box = document.getElementById(id);
      if (box) box.innerHTML = aiModeHtml();
    });
  }

  function chatPayload(a, message, history) {
    return {
      assistant: {
        name: a.name || '',
        persona: a.personaLabel || a.persona || '',
        task: a.taskLabel || a.task || '',
        instructions: a.instructions || '',
        greeting: a.greeting || '',
        modelId: a.modelId || '',
        modelName: a.modelName || '',
        references: (Array.isArray(a.references) ? a.references : [])
          .filter((r) => r && r.text)
          .slice(0, 5)
          .map((r) => ({ name: r.name || 'Reference', text: String(r.text).slice(0, 6000) }))
      },
      message: message,
      history: (history || [])
        .filter((m) => m && !m.pending && !m.error && (m.role === 'user' || m.role === 'assistant'))
        .slice(-10)
        .map((m) => ({ role: m.role, text: m.text }))
    };
  }

  function aiErrorText(code) {
    if (code === 'not_configured') return t('Live AI is not configured on the server. Switch to Local demo to test the assistant.', 'الذكاء الاصطناعي المباشر غير مهيأ على الخادم. انتقل إلى الوضع التجريبي المحلي لاختبار المساعد.');
    if (code === 'rate_limited') return t('Too many test messages. Wait a minute and try again.', 'رسائل تجريبية كثيرة. انتظر دقيقة ثم حاول مرة أخرى.');
    if (code === 'timeout') return t('The AI model took too long to reply. Try again.', 'استغرق نموذج الذكاء الاصطناعي وقتاً طويلاً. حاول مرة أخرى.');
    if (code === 'bad_request') return t('The message could not be sent. Shorten it and try again.', 'تعذر إرسال الرسالة. اختصرها وحاول مرة أخرى.');
    if (code === 'forbidden') return t('This page cannot call the AI endpoint. Open the site on its main domain and try again.', 'لا تستطيع هذه الصفحة استدعاء نقطة الذكاء الاصطناعي. افتح الموقع على نطاقه الرئيسي وحاول مرة أخرى.');
    return t('The AI model did not reply. Check the connection or switch to Local demo.', 'لم يرد نموذج الذكاء الاصطناعي. تحقق من الاتصال أو انتقل إلى الوضع التجريبي المحلي.');
  }

  function scrollChat(id) {
    const chat = document.getElementById(id);
    if (chat) chat.scrollTop = chat.scrollHeight;
  }

  function isAr() {
    return document.documentElement.getAttribute('lang') === 'ar' || !!(window.NXI18n && window.NXI18n.isAr);
  }
  function L(en, ar) { return isAr() ? ar : en; }
  function t(en, ar) { return L(en, ar); }
  function toast(message) { if (NX && NX.toast) NX.toast(message); }

  const PERSONAS = [
    { id: 'professional', en: 'Professional', ar: 'احترافية', descEn: 'Clear, concise, business-ready.', descAr: 'واضحة ومختصرة وجاهزة للعمل.' },
    { id: 'friendly', en: 'Friendly', ar: 'ودّية', descEn: 'Warm, patient and easy to read.', descAr: 'دافئة وصبورة وسهلة القراءة.' },
    { id: 'creative', en: 'Creative', ar: 'إبداعية', descEn: 'Bold ideas and fresh angles.', descAr: 'أفكار جريئة وزوايا جديدة.' },
    { id: 'technical', en: 'Technical', ar: 'تقنية', descEn: 'Precise, structured and factual.', descAr: 'دقيقة ومنظمة وواقعية.' },
    { id: 'mentor', en: 'Mentor', ar: 'مُرشِدة', descEn: 'Explains step by step and checks understanding.', descAr: 'تشرح خطوة بخطوة وتتأكد من الفهم.' },
    { id: 'custom', en: 'Custom persona', ar: 'شخصية مخصصة', descEn: 'Describe the voice you want.', descAr: 'صف النبرة التي تريدها.' }
  ];
  const TASKS = [
    { id: 'writing', en: 'Writing', ar: 'الكتابة' },
    { id: 'coding', en: 'Coding', ar: 'البرمجة' },
    { id: 'marketing', en: 'Marketing', ar: 'التسويق' },
    { id: 'research', en: 'Research', ar: 'البحث' },
    { id: 'support', en: 'Customer support', ar: 'دعم العملاء' },
    { id: 'education', en: 'Education', ar: 'التعليم' },
    { id: 'custom', en: 'Custom task', ar: 'مهمة مخصصة' }
  ];
  const PRICING_AR = { Free: 'مجاني', Freemium: 'مجاني جزئياً', Paid: 'مدفوع' };
  const COUNTRIES = {};

  function findIn(list, id) { return list.find((x) => x.id === id); }
  function personaLabel(id, custom) {
    const item = findIn(PERSONAS, id);
    if (id === 'custom') return String(custom || '').trim() || L('Custom persona', 'شخصية مخصصة');
    return L(item ? item.en : id || '', item ? item.ar : id || '');
  }
  function taskLabel(id, custom) {
    const item = findIn(TASKS, id);
    if (id === 'custom') return String(custom || '').trim() || L('Custom task', 'مهمة مخصصة');
    return L(item ? item.en : id || '', item ? item.ar : id || '');
  }
  function pricingLabel(p) { return isAr() ? (PRICING_AR[p] || p) : p; }
  function modelList() {
    try { return Store.snapshot().models || []; } catch (error) { return []; }
  }
  function modelById(id) { return modelList().find((m) => m.id === id) || null; }
  function modelLabel(m) {
    if (!m) return '';
    return m.name + ' — ' + m.provider + ' (' + pricingLabel(m.pricing) + ')';
  }
  function formatDate(value) {
    if (!value) return '';
    try { return new Intl.DateTimeFormat(isAr() ? 'ar' : 'en', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(value)); }
    catch (error) { return String(value).slice(0, 10); }
  }
  function sizeLabel(bytes) {
    const n = Number(bytes || 0);
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(0) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }
  function monogram(name) {
    const words = String(name || 'AI').trim().split(/\s+/).filter(Boolean);
    const a = (words[0] || 'A')[0] || 'A';
    const b = words[1] ? words[1][0] : ((words[0] || '')[1] || 'I');
    return (a + b).toUpperCase();
  }
  function extOf(name) { const m = String(name || '').toLowerCase().match(/\.([a-z0-9]+)$/); return m ? m[1] : ''; }
  function isAccepted(file) {
    const ext = extOf(file.name);
    return ACCEPTED.indexOf(ext) !== -1;
  }
  function initialsForMono(name) { return monogram(name); }

  /* ---------------------------------------------------------------------- */
  /* PDF text extraction (optional, loaded only when a PDF is selected)      */
  /* ---------------------------------------------------------------------- */
  let pdfLoading = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (pdfLoading) return pdfLoading;
    pdfLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
      script.onload = () => {
        if (!window.pdfjsLib) { reject(new Error('PDF reader unavailable')); return; }
        try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; } catch (error) { /* ignore */ }
        resolve(window.pdfjsLib);
      };
      script.onerror = () => reject(new Error('PDF reader unavailable'));
      document.head.appendChild(script);
    });
    return pdfLoading;
  }
  async function extractPdfText(file) {
    try {
      const pdfjs = await loadPdfJs();
      const buffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: buffer }).promise;
      let text = '';
      const maxPages = Math.min(pdf.numPages, 12);
      for (let p = 1; p <= maxPages; p += 1) {
        const page = await pdf.getPage(p);
        const content = await page.getTextContent();
        text += content.items.map((item) => item.str || '').join(' ') + '\n';
        if (text.length >= 6000) break;
      }
      return text.trim().slice(0, 6000);
    } catch (error) { return ''; }
  }
  async function extractText(file) {
    const ext = extOf(file.name);
    if (['txt', 'md'].indexOf(ext) !== -1) {
      try { return (await file.text()).trim().slice(0, 6000); } catch (error) { return ''; }
    }
    if (ext === 'pdf') return extractPdfText(file);
    return '';
  }

  /* ---------------------------------------------------------------------- */
  /* Shared helpers                                                          */
  /* ---------------------------------------------------------------------- */
  const DEFAULT_FORM = {
    name: '', persona: 'professional', personaCustom: '', task: 'writing', taskCustom: '',
    instructions: '', greeting: '', starterRaw: '', modelId: 'chatgpt'
  };
  function defaultForm() {
    const form = Object.assign({}, DEFAULT_FORM);
    const models = modelList();
    if (!models.some((m) => m.id === form.modelId)) form.modelId = models[0] ? models[0].id : '';
    return form;
  }
  function option(value, label, current) {
    return '<option value="' + e(value) + '"' + (String(value) === String(current) ? ' selected' : '') + '>' + e(label) + '</option>';
  }
  function modelOptions(current) {
    const models = modelList().slice().sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
    return models.map((m) => option(m.id, modelLabel(m), current)).join('');
  }
  function personaOptions(current) {
    return PERSONAS.map((p) => option(p.id, L(p.en, p.ar), current)).join('');
  }
  function taskOptions(current) {
    return TASKS.map((p) => option(p.id, L(p.en, p.ar), current)).join('');
  }
  function pricingBadge(p) {
    const cls = p === 'Free' ? 'badge-free' : (p === 'Freemium' ? 'badge-freemium' : 'badge-paid');
    return '<span class="badge ' + cls + '">' + e(pricingLabel(p)) + '</span>';
  }

  /* ---------------------------------------------------------------------- */
  /* Demo reply                                                              */
  /* ---------------------------------------------------------------------- */
  function demoReply(a, message) {
    const text = String(message || '').trim();
    const ar = isAr();
    const refs = Array.isArray(a.references) ? a.references.length : 0;
    const name = a.name || (ar ? 'المساعد' : 'Assistant');
    const task = a.task || 'general';
    let body;
    if (ar) {
      if (task === 'writing') body = 'أقترح هذه البداية:\n1. حدّد الجمهور والهدف في جملة واحدة.\n2. اكتب مقدمة قصيرة تشرح الفكرة.\n3. أضف ثلاث نقاط رئيسية مع مثال لكل نقطة.\n4. اختم بخطوة عملية واضحة.';
      else if (task === 'coding') body = 'خطة أولية:\n1. اكتب المتطلبات في نقاط قصيرة.\n2. قسّم الحل إلى دوال صغيرة قابلة للاختبار.\n3. عالج المدخلات غير الصحيحة أولاً.\n4. اختبر حالة ناجحة وحالة فاشلة.';
      else if (task === 'marketing') body = 'ثلاث زوايا تسويقية:\n1. النتيجة السريعة: ماذا يكسب العميل اليوم؟\n2. المشكلة الشائعة: أظهر وجعاً يعرفه الجمهور.\n3. الدليل العملي: اعرض خطوات أو مثالاً واضحاً.';
      else if (task === 'research') body = 'خطة بحث مختصرة:\n1. اكتب السؤال الرئيسي.\n2. اجمع المصادر الرسمية أولاً.\n3. افصل الحقائق الموثّقة عن الرأي.\n4. لخّص النتائج في جدول واحد.';
      else if (task === 'support') body = 'رد مقترح لخدمة العملاء:\n1. اعترف بالمشكلة بلطف.\n2. اشرح الخطوة التالية بوضوح.\n3. أعطِ وقتاً متوقعاً للحل.\n4. اسأل هل تحتاج مساعدة أخرى.';
      else if (task === 'education') body = 'شرح مبسّط:\n1. ابدأ بمثال من الحياة اليومية.\n2. عرّف المصطلح الأساسي.\n3. اعرض خطوات الحل.\n4. اختم بسؤال قصير للتحقق من الفهم.';
      else body = 'هذه طريقة مقترحة للتعامل مع طلبك:\n1. فهم الهدف.\n2. تقسيم المهمة.\n3. تنفيذ الخطوة الأولى.\n4. مراجعة النتيجة.';
      return 'معاينة تجريبية — لا يوجد نموذج ذكاء اصطناعي مباشر متصل.\n\n' + body +
        (refs ? '\n\nالمراجع المرفقة: ' + refs + ' ملف. سيساعد المحتوى المستخرج النموذج عند الربط.' : '') +
        (text ? '\n\nطلبك: «' + text.slice(0, 140) + '»' : '');
    }
    if (task === 'writing') body = 'A simple opening plan:\n1. Name the audience and the goal in one sentence.\n2. Write a short opening that states the idea.\n3. Add three key points, each with one example.\n4. End with a clear next step.';
    else if (task === 'coding') body = 'A first plan:\n1. Write the requirements as short bullets.\n2. Split the solution into small testable functions.\n3. Handle bad input first.\n4. Test one success case and one failure case.';
    else if (task === 'marketing') body = 'Three campaign angles:\n1. The fast win: what does the customer gain today?\n2. The common problem: name a pain the audience knows.\n3. The proof: show a process or a clear example.';
    else if (task === 'research') body = 'A short research plan:\n1. Write the main question.\n2. Collect official sources first.\n3. Separate verified facts from opinion.\n4. Summarise the findings in one table.';
    else if (task === 'support') body = 'A suggested support reply:\n1. Acknowledge the problem kindly.\n2. Explain the next step clearly.\n3. Give an expected time for the fix.\n4. Ask if anything else is needed.';
    else if (task === 'education') body = 'A simple explanation:\n1. Start with an everyday example.\n2. Define the main term.\n3. Show the steps.\n4. End with one short check-for-understanding question.';
    else body = 'A suggested way to handle your request:\n1. Clarify the goal.\n2. Split the task.\n3. Do the first step.\n4. Review the result.';
    return 'Demo preview — no live AI model is connected.\n\n' + body +
      (refs ? '\n\nAttached references: ' + refs + ' file(s). Their extracted text will help the model when a live connection is added.' : '') +
      (text ? '\n\nYour request: "' + text.slice(0, 140) + '"' : '');
  }

  function chatMessagesHtml(messages, fallbackName) {
    return (messages || []).map((m) => {
      const extra = (m.pending ? ' pending' : '') + (m.error ? ' error' : '');
      const who = m.role === 'user' ? L('You', 'أنت') : (m.name || fallbackName || L('Assistant', 'المساعد'));
      return '<div class="chat-msg ' + m.role + extra + '"><span class="chat-who">' + e(who) + '</span><p>' + e(m.text).replace(/\n/g, '<br>') + '</p></div>';
    }).join('');
  }
  function chatHtml(messages, idPrefix, starterPrompts) {
    const starters = (starterPrompts || []).filter(Boolean);
    return '<div class="studio-chat" id="' + idPrefix + 'Chat" aria-live="polite">' +
      (messages.length ? chatMessagesHtml(messages, '') : '<p class="small muted studio-chat-empty">' + e(L('Send a test message to preview how this assistant is set up.', 'أرسل رسالة تجريبية لمعاينة إعداد هذا المساعد.')) + '</p>') +
      '</div>' +
      (starters.length ? '<div class="studio-starters">' + starters.map((s) => '<button type="button" class="starter-chip" data-starter="' + e(s) + '">' + e(s) + '</button>').join('') + '</div>' : '');
  }

  /* ====================================================================== */
  /* PUBLIC STUDIO PAGE                                                      */
  /* ====================================================================== */
  let studio = null;
  let studioBound = false;

  function studioShell(state) {
    const f = state.form;
    const models = modelList();
    const editing = !!state.editId;
    const customPersona = f.persona === 'custom';
    const customTask = f.task === 'custom';
    return '<div class="container studio-page">' +
      '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">' + e(L('Home', 'الرئيسية')) + '</a><span aria-hidden="true">/</span><span aria-current="page">' + e(L('AI Studio', 'استوديو الذكاء الاصطناعي')) + '</span></nav>' +
      '<div class="studio-hero">' +
        '<div>' +
          '<span class="eyebrow">NEXORA AI STUDIO</span>' +
          '<h1>' + e(L('Build your own AI assistant.', 'اصنع مساعدك الذكي.')) + '</h1>' +
          '<p class="lead">' + e(L('No code needed. Choose a name and persona, set the task and instructions, attach references, pick a model, test and share.', 'دون الحاجة إلى البرمجة. اختر الاسم والشخصية، وحدّد المهمة والتعليمات، وأرفق المراجع، واختر النموذج، وجرّب ثم شارك.')) + '</p>' +
          '<div class="studio-badges"><span class="badge badge-lime">' + e(L('No code', 'بلا برمجة')) + '</span><span class="badge badge-outline">' + e(L('PDF & docs as references', 'ملفات PDF ومستندات كمراجع')) + '</span><span class="badge badge-outline">' + e(L('Shareable link', 'رابط قابل للمشاركة')) + '</span></div>' +
        '</div>' +
        '<div class="studio-card studio-mode-card" id="studioModePanel"></div>' +
      '</div>' +
      '<div class="studio-layout">' +
        '<form class="studio-form" id="studioForm" novalidate>' +
          '<section class="studio-step">' +
            '<div class="studio-step-head"><span class="studio-step-num">1</span><div><h2>' + e(L('Name and persona', 'الاسم والشخصية')) + '</h2><p>' + e(L('Give the assistant a clear identity.', 'أعطِ المساعد هوية واضحة.')) + '</p></div></div>' +
            '<div class="form-grid">' +
              '<div class="field full"><label for="studioName">' + e(L('Assistant name', 'اسم المساعد')) + ' <span class="req">*</span></label><input class="input" id="studioName" name="name" type="text" maxlength="60" value="' + e(f.name) + '" placeholder="' + e(L('e.g. Nova, the product writing partner', 'مثال: نورا، شريكة كتابة المحتوى')) + '" required></div>' +
              '<div class="field"><label for="studioPersona">' + e(L('Persona', 'الشخصية')) + '</label><select class="select" id="studioPersona" name="persona">' + personaOptions(f.persona) + '</select></div>' +
              '<div class="field"><label for="studioGreeting">' + e(L('Opening greeting', 'رسالة الترحيب')) + '</label><input class="input" id="studioGreeting" name="greeting" type="text" maxlength="140" value="' + e(f.greeting) + '" placeholder="' + e(L('Hi! Send me your brief and I will help.', 'مرحباً! أرسل لي موجزك وسأساعدك.')) + '"></div>' +
              '<div class="field full" id="studioPersonaCustomWrap"' + (customPersona ? '' : ' hidden') + '><label for="studioPersonaCustom">' + e(L('Describe the custom persona', 'صف الشخصية المخصصة')) + '</label><input class="input" id="studioPersonaCustom" name="personaCustom" type="text" maxlength="120" value="' + e(f.personaCustom) + '" placeholder="' + e(L('e.g. Calm editor who asks one smart question before writing', 'مثال: محرر هادئ يسأل سؤالاً ذكياً قبل الكتابة')) + '"></div>' +
            '</div>' +
          '</section>' +

          '<section class="studio-step">' +
            '<div class="studio-step-head"><span class="studio-step-num">2</span><div><h2>' + e(L('Main task', 'المهمة الأساسية')) + '</h2><p>' + e(L('What should this assistant do most of the time?', 'ما الذي سيفعله هذا المساعد في معظم الوقت؟')) + '</p></div></div>' +
            '<div class="form-grid">' +
              '<div class="field"><label for="studioTask">' + e(L('Task', 'المهمة')) + '</label><select class="select" id="studioTask" name="task">' + taskOptions(f.task) + '</select></div>' +
              '<div class="field" id="studioTaskCustomWrap"' + (customTask ? '' : ' hidden') + '><label for="studioTaskCustom">' + e(L('Describe the custom task', 'صف المهمة المخصصة')) + '</label><input class="input" id="studioTaskCustom" name="taskCustom" type="text" maxlength="120" value="' + e(f.taskCustom) + '" placeholder="' + e(L('e.g. Turn calls into follow-up emails', 'مثال: تحويل المكالمات إلى رسائل متابعة')) + '"></div>' +
            '</div>' +
          '</section>' +

          '<section class="studio-step">' +
            '<div class="studio-step-head"><span class="studio-step-num">3</span><div><h2>' + e(L('Instructions', 'التعليمات')) + '</h2><p>' + e(L('Tell the assistant what to follow: tone, rules, format and what to avoid.', 'أخبر المساعد بما يجب أن يتبعه: النبرة والقواعد والتنسيق وما يجب تجنبه.')) + '</p></div></div>' +
            '<div class="field"><label for="studioInstructions">' + e(L('Instructions the assistant must follow', 'التعليمات التي يجب أن يتبعها المساعد')) + ' <span class="req">*</span></label><textarea class="textarea studio-instructions" id="studioInstructions" name="instructions" maxlength="6000" placeholder="' + e(L('Example: Always answer in short paragraphs. Ask for the audience before writing. Use British spelling. End with one next step.', 'مثال: أجب دائماً بفقرات قصيرة. اسأل عن الجمهور قبل الكتابة. استخدم لغة واضحة. اختم بخطوة تالية واحدة.')) + '" required>' + e(f.instructions) + '</textarea><span class="hint">' + e(L('These instructions stay private. They are not shown on the public share page.', 'تبقى هذه التعليمات خاصة. لا تظهر في صفحة المشاركة العامة.')) + '</span></div>' +
            '<div class="field"><label for="studioStarters">' + e(L('Starter prompts (one per line, optional)', 'موجّهات البداية (سطر لكل واحد، اختياري)')) + '</label><textarea class="textarea studio-starters-input" id="studioStarters" name="starterRaw" maxlength="600" placeholder="' + e(L('Write a launch email for a new coffee blend\nReview my landing page headline', 'اكتب بريد إطلاق لخلطة قهوة جديدة\nراجع عنوان صفحة الهبوط')) + '">' + e(f.starterRaw) + '</textarea></div>' +
          '</section>' +

          '<section class="studio-step">' +
            '<div class="studio-step-head"><span class="studio-step-num">4</span><div><h2>' + e(L('Reference files', 'الملفات المرجعية')) + '</h2><p>' + e(L('Upload PDFs or documents the assistant should use as references.', 'ارفع ملفات PDF أو مستندات ليستخدمها المساعد كمراجع.')) + '</p></div></div>' +
            '<div class="studio-dropzone" id="studioDropzone" data-dropzone>' +
              '<span class="icon-tile lime">' + ic('upload') + '</span>' +
              '<div><strong>' + e(L('Drop files here, or choose files', 'أفلت الملفات هنا، أو اختر الملفات')) + '</strong><span class="small muted">' + e(L('PDF, DOC, DOCX, TXT or MD · up to', 'PDF أو DOC أو DOCX أو TXT أو MD · حتى')) + ' ' + MAX_FILES + ' ' + e(L('files', 'ملفات')) + ' · ' + MAX_MB + ' MB ' + e(L('each', 'لكل ملف')) + '</span></div>' +
              '<label class="btn btn-secondary btn-sm" for="studioFiles">' + ic('file', 'icon icon-sm') + ' ' + e(L('Choose files', 'اختر الملفات')) + '</label>' +
              '<input class="sr-only" id="studioFiles" type="file" multiple accept="' + ACCEPTED.map((x) => '.' + x).join(',') + '">' +
            '</div>' +
            '<div class="studio-file-list" id="studioRefList"></div>' +
          '</section>' +

          '<section class="studio-step">' +
            '<div class="studio-step-head"><span class="studio-step-num">5</span><div><h2>' + e(L('Choose a model', 'اختر النموذج')) + '</h2><p>' + e(L('Pick an available AI model from the NEXORA directory.', 'اختر نموذج ذكاء اصطناعي متاحاً من دليل NEXORA.')) + '</p></div></div>' +
            '<div class="field"><label for="studioModel">' + e(L('Model', 'النموذج')) + ' <span class="req">*</span></label><select class="select" id="studioModel" name="modelId">' + modelOptions(f.modelId) + '</select>' +
              '<span class="hint">' + (models.length ? e(L('Live test replies come from the model connected on the NEXORA server. Your model choice is saved with the assistant and added to its prompt.', 'تأتي الردود التجريبية المباشرة من النموذج المتصل على خادم NEXORA. يُحفظ اختيارك للنموذج مع المساعد ويُضاف إلى موجّهه.')) : e(L('The model directory is loading.', 'دليل النماذج قيد التحميل.'))) + '</span></div>' +
          '</section>' +

          '<section class="studio-step studio-step-final">' +
            '<div class="studio-step-head"><span class="studio-step-num">6</span><div><h2>' + e(L('Test, save and share', 'اختبر واحفظ وشارك')) + '</h2><p>' + e(L('Try the assistant in the preview panel, then save it. After saving you can create a share link.', 'جرّب المساعد في لوحة المعاينة ثم احفظه. بعد الحفظ يمكنك إنشاء رابط مشاركة.')) + '</p></div></div>' +
            '<div class="studio-save-row">' +
              '<button type="button" class="btn btn-primary btn-lg" id="studioSaveBtn" data-studio-save>' + ic('save', 'icon icon-sm') + ' <span>' + e(editing ? L('Update assistant', 'تحديث المساعد') : L('Save assistant', 'حفظ المساعد')) + '</span></button>' +
              '<span class="small muted" id="studioSaveStatus" role="status" aria-live="polite"></span>' +
            '</div>' +
          '</section>' +
        '</form>' +

        '<aside class="studio-aside">' +
          '<div class="studio-card studio-preview-card" id="studioPreviewCard">' +
            '<div class="studio-card-head"><span class="eyebrow">' + e(L('Preview', 'معاينة')) + '</span><h2>' + e(L('Your assistant', 'مساعدك')) + '</h2></div>' +
            '<div id="studioPreviewBody"></div>' +
          '</div>' +
          '<div class="studio-card" id="studioTestCard">' +
            '<div class="studio-card-head"><span class="eyebrow">' + e(L('Test', 'تجربة')) + '</span><h2>' + e(L('Try the assistant', 'جرّب المساعد')) + '</h2></div>' +
            '<div id="studioAiMode"></div>' +
            '<div id="studioTestBody"></div>' +
            '<form class="studio-test-form" id="studioTestForm" novalidate><label class="sr-only" for="studioTestInput">' + e(L('Test message', 'رسالة تجريبية')) + '</label><input class="input" id="studioTestInput" type="text" maxlength="400" placeholder="' + e(L('Ask the assistant something…', 'اسأل المساعد شيئاً…')) + '" autocomplete="off"><button class="btn btn-primary btn-sm" type="submit" id="studioTestSend">' + ic('arrow-right', 'icon icon-sm') + ' ' + e(L('Test', 'جرّب')) + '</button></form>' +
            '<details class="studio-prompt"><summary>' + e(L('View the prompt to copy into the model', 'اعرض الموجّه لنسخه إلى النموذج')) + '</summary><pre id="studioPromptText"></pre><button type="button" class="btn btn-secondary btn-sm" data-copy-prompt>' + ic('link', 'icon icon-sm') + ' ' + e(L('Copy prompt', 'نسخ الموجّه')) + '</button></details>' +
          '</div>' +
          '<div class="studio-card" id="studioShareCard">' +
            '<div class="studio-card-head"><span class="eyebrow">' + e(L('Save & share', 'الحفظ والمشاركة')) + '</span><h2>' + e(L('Share link', 'رابط المشاركة')) + '</h2></div>' +
            '<div id="studioShareBody"></div>' +
          '</div>' +
        '</aside>' +
      '</div>' +
    '</div>';
  }

  function studioModeHtml() {
    const ar = isAr();
    if (Cloud.mode !== 'cloud') {
      return '<span class="eyebrow">' + e(t('Storage', 'التخزين')) + '</span>' +
        '<h2>' + e(t('Local demo mode', 'وضع تجريبي محلي')) + '</h2>' +
        '<p class="small muted">' + e(t('Cloud storage is not configured yet. Assistants stay in this browser only, and share links work only on this device.', 'التخزين السحابي غير مهيأ بعد. تبقى المساعدات في هذا المتصفح فقط، وتعمل روابط المشاركة على هذا الجهاز فقط.')) + '</p>' +
        '<div class="notice notice-lime studio-mode-note">' + ic('info', 'icon icon-sm') + '<span>' + e(t('To turn on cloud storage and the owner admin, add the Firebase config in assets/js/cloud-config.js.', 'لتشغيل التخزين السحابي ولوحة المالك، أضف إعدادات Firebase في assets/js/cloud-config.js.')) + '</span></div>';
    }
    const user = Cloud.currentUser();
    if (user) {
      return '<span class="eyebrow">' + e(t('Cloud storage', 'التخزين السحابي')) + '</span>' +
        '<h2>' + e(t('Connected', 'متصل')) + '</h2>' +
        '<p class="small muted">' + e(t('Signed in as', 'مسجّل الدخول باسم')) + ' <strong>' + e(user.email || '') + '</strong>' + (Cloud.isOwner(user) ? ' · <span class="badge badge-lime">' + e(t('Owner', 'المالك')) + '</span>' : '') + '</p>' +
        '<p class="small muted">' + e(t('Private details are visible only to you and the site owner. A shared link shows the public profile only.', 'التفاصيل الخاصة مرئية لك وللمالك فقط. رابط المشاركة يعرض الملف العام فقط.')) + '</p>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-studio-signout>' + e(t('Sign out', 'تسجيل الخروج')) + '</button>';
    }
    return '<span class="eyebrow">' + e(t('Cloud storage', 'التخزين السحابي')) + '</span>' +
      '<h2>' + e(t('Sign in to save', 'سجّل الدخول للحفظ')) + '</h2>' +
      '<p class="small muted">' + e(t('Cloud storage is on. Sign in with Google to save assistants and create share links.', 'التخزين السحابي مفعّل. سجّل الدخول عبر Google لحفظ المساعدات وإنشاء روابط المشاركة.')) + '</p>' +
      '<button type="button" class="btn btn-primary btn-sm btn-block" data-studio-google>' + e(t('Continue with Google', 'المتابعة عبر Google')) + '</button>' +
      '<details class="studio-email-link"><summary>' + e(t('Use an email sign-in link instead', 'استخدم رابط دخول بالبريد بدلاً من ذلك')) + '</summary><div class="studio-email-row"><label class="sr-only" for="studioEmail">' + e(t('Email address', 'البريد الإلكتروني')) + '</label><input class="input" id="studioEmail" type="email" placeholder="you@example.com" autocomplete="email"><button type="button" class="btn btn-secondary btn-sm" data-studio-email-link>' + e(t('Send link', 'أرسل الرابط')) + '</button></div></details>';
  }

  function renderStudioMode() {
    const panel = document.getElementById('studioModePanel');
    if (panel) panel.innerHTML = studioModeHtml();
  }

  function studioFilesHtml() {
    if (!studio || !studio.refs.length) return '<p class="small muted studio-no-files">' + e(t('No reference files yet. You can save without files.', 'لا توجد ملفات مرجعية بعد. يمكنك الحفظ دون ملفات.')) + '</p>';
    return studio.refs.map((r, i) =>
      '<div class="studio-file-item"><span class="icon-tile">' + ic('file') + '</span><span class="studio-file-main"><strong>' + e(r.name) + '</strong><span>' + sizeLabel(r.size) + ' · ' + e(r.extraction === 'ready' ? t('Text ready', 'النص جاهز') : t('File attached', 'الملف مرفق')) + '</span></span><button type="button" class="icon-btn" data-ref-remove="' + i + '" aria-label="' + e(t('Remove file', 'إزالة الملف')) + '">' + ic('trash') + '</button></div>'
    ).join('');
  }

  function renderStudioFiles() {
    const list = document.getElementById('studioRefList');
    if (list) list.innerHTML = studioFilesHtml();
  }

  function previewHtml() {
    const a = studioPreviewData();
    const model = modelById(a.modelId);
    const refs = a.references || [];
    return '<div class="studio-preview-top">' +
      '<span class="studio-avatar">' + e(monogram(a.name || 'AI')) + '</span>' +
      '<div><h3>' + e(a.name || t('Untitled assistant', 'مساعد بلا اسم')) + '</h3><p class="small muted">' + e(a.personaLabel || '—') + ' · ' + e(a.taskLabel || '—') + '</p></div>' +
      '</div>' +
      '<dl class="studio-facts">' +
        '<div><dt>' + e(t('Model', 'النموذج')) + '</dt><dd>' + (model ? e(model.name) + ' ' + pricingBadge(model.pricing) : e(a.modelName || '—')) + '</dd></div>' +
        '<div><dt>' + e(t('References', 'المراجع')) + '</dt><dd>' + e(String(refs.length)) + ' ' + e(t('file(s)', 'ملف')) + '</dd></div>' +
        '<div><dt>' + e(t('Greeting', 'الترحيب')) + '</dt><dd>' + e(a.greeting || '—') + '</dd></div>' +
      '</dl>' +
      (a.starterPrompts && a.starterPrompts.length ? '<div class="studio-preview-tags">' + a.starterPrompts.map((s) => '<span class="tag">' + e(s) + '</span>').join('') + '</div>' : '') +
      (a.instructions ? '<details class="studio-prompt"><summary>' + e(t('Instructions preview', 'معاينة التعليمات')) + '</summary><p class="small muted">' + e(a.instructions.slice(0, 260)) + (a.instructions.length > 260 ? '…' : '') + '</p></details>' : '');
  }

  function studioPreviewData() {
    const f = studio.form;
    const model = modelById(f.modelId);
    const starters = String(f.starterRaw || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 4);
    return {
      name: f.name.trim(), persona: f.persona, personaLabel: personaLabel(f.persona, f.personaCustom),
      task: f.task, taskLabel: taskLabel(f.task, f.taskCustom), instructions: f.instructions.trim(),
      greeting: f.greeting.trim(), starterPrompts: starters, modelId: f.modelId,
      modelName: model ? model.name : '', provider: model ? model.provider : '',
      references: studio.refs
    };
  }

  function promptText() {
    const a = studioPreviewData();
    const refs = a.references || [];
    const lines = [];
    lines.push('You are ' + (a.name || 'an AI assistant') + '.');
    lines.push('Persona: ' + (a.personaLabel || a.persona) + '.');
    lines.push('Main task: ' + (a.taskLabel || a.task) + '.');
    if (a.greeting) lines.push('Opening greeting: ' + a.greeting);
    if (a.instructions) lines.push('Instructions:\n' + a.instructions);
    if (refs.length) {
      lines.push('Reference files (use these as background):\n' + refs.map((r, i) => (i + 1) + '. ' + r.name + (r.text ? '\n---\n' + r.text.slice(0, 1200) + '\n---' : '')).join('\n'));
    }
    lines.push('Chosen model: ' + (a.modelName || a.modelId || 'not set') + '.');
    return lines.join('\n\n');
  }

  function updateStudioPreview() {
    const body = document.getElementById('studioPreviewBody');
    if (body) body.innerHTML = previewHtml();
    const prompt = document.getElementById('studioPromptText');
    if (prompt) prompt.textContent = promptText();
    const testBody = document.getElementById('studioTestBody');
    if (testBody) {
      const data = studioPreviewData();
      testBody.innerHTML = chatHtml(studio.messages, 'studioTest', data.starterPrompts);
      scrollChat('studioTestChat');
    }
    const send = document.getElementById('studioTestSend');
    if (send) send.disabled = !!(studio && studio.testing);
  }

  function shareUrl(shareId) {
    return window.location.origin + '/pages/assistant.html?share=' + encodeURIComponent(shareId);
  }

  function sharePanelHtml() {
    if (!studio.savedId) {
      return '<p class="small muted">' + e(t('Save the assistant first, then create a share link. The link opens a public page with the name, persona, task, model and starter prompts only.', 'احفظ المساعد أولاً ثم أنشئ رابط مشاركة. يفتح الرابط صفحة عامة تعرض الاسم والشخصية والمهمة والنموذج وموجّهات البداية فقط.')) + '</p>' +
        (Cloud.mode === 'local' ? '<div class="notice notice-lime">' + ic('info', 'icon icon-sm') + '<span>' + e(t('Local demo: data stays in this browser.', 'تجريبي محلي: تبقى البيانات في هذا المتصفح.')) + '</span></div>' : '');
    }
    const localNote = Cloud.mode === 'local' ? '<div class="notice notice-lime studio-mode-note">' + ic('info', 'icon icon-sm') + '<span>' + e(t('Local demo mode: the share link works only in this browser until cloud storage is configured.', 'وضع تجريبي محلي: يعمل رابط المشاركة في هذا المتصفح فقط حتى يتم تهيئة التخزين السحابي.')) + '</span></div>' : '';
    if (!studio.shared || !studio.shareId) {
      return '<p class="small muted">' + e(t('The assistant is saved privately. Create a link when you are ready to share the public profile.', 'المساعد محفوظ بشكل خاص. أنشئ رابطاً عندما تكون جاهزاً لمشاركة الملف العام.')) + '</p>' +
        '<button type="button" class="btn btn-primary btn-block" data-studio-share>' + ic('link', 'icon icon-sm') + ' ' + e(t('Create share link', 'إنشاء رابط مشاركة')) + '</button>' + localNote;
    }
    const url = shareUrl(studio.shareId);
    return '<p class="small muted">' + e(t('Anyone with this link can see the public profile. Instructions and files stay private.', 'أي شخص لديه هذا الرابط يمكنه رؤية الملف العام. تبقى التعليمات والملفات خاصة.')) + '</p>' +
      '<div class="studio-share-row"><label class="sr-only" for="studioShareLink">' + e(t('Share link', 'رابط المشاركة')) + '</label><input class="input" id="studioShareLink" type="text" readonly value="' + e(url) + '"><button type="button" class="btn btn-primary btn-sm" data-studio-copy>' + ic('link', 'icon icon-sm') + ' ' + e(t('Copy', 'نسخ')) + '</button></div>' +
      '<div class="btn-row studio-share-actions"><a class="btn btn-secondary btn-sm" href="' + e(url) + '" target="_blank" rel="noopener">' + ic('external', 'icon icon-sm') + ' ' + e(t('Open page', 'فتح الصفحة')) + '</a><button type="button" class="btn btn-ghost btn-sm" data-studio-unshare>' + e(t('Stop sharing', 'إيقاف المشاركة')) + '</button></div>' + localNote;
  }

  function renderStudioShare() {
    const body = document.getElementById('studioShareBody');
    if (body) body.innerHTML = sharePanelHtml();
  }

  function renderStudioAll() {
    if (!studio) return;
    root.innerHTML = studioShell(studio);
    renderStudioMode();
    renderStudioFiles();
    refreshAiModeUi();
    updateStudioPreview();
    renderStudioShare();
  }

  function syncStudioForm() {
    if (!studio) return;
    const q = (name) => root.querySelector('[name="' + name + '"]');
    const name = q('name'); if (name) studio.form.name = name.value;
    const persona = q('persona'); if (persona) studio.form.persona = persona.value;
    const personaCustom = q('personaCustom'); if (personaCustom) studio.form.personaCustom = personaCustom.value;
    const task = q('task'); if (task) studio.form.task = task.value;
    const taskCustom = q('taskCustom'); if (taskCustom) studio.form.taskCustom = taskCustom.value;
    const instructions = q('instructions'); if (instructions) studio.form.instructions = instructions.value;
    const greeting = q('greeting'); if (greeting) studio.form.greeting = greeting.value;
    const starterRaw = q('starterRaw'); if (starterRaw) studio.form.starterRaw = starterRaw.value;
    const modelId = q('modelId'); if (modelId) studio.form.modelId = modelId.value;
  }

  function fillStudioForm(record) {
    const f = studio.form;
    f.name = record.name || '';
    f.persona = record.persona || 'professional';
    f.personaCustom = record.persona === 'custom' ? (record.personaLabel || '') : '';
    f.task = record.task || 'writing';
    f.taskCustom = record.task === 'custom' ? (record.taskLabel || '') : '';
    f.instructions = record.instructions || '';
    f.greeting = record.greeting || '';
    f.starterRaw = (record.starterPrompts || []).join('\n');
    f.modelId = record.modelId || defaultForm().modelId;
    studio.editId = record.id || '';
    studio.savedId = record.id || '';
    studio.shared = !!record.shared;
    studio.shareId = record.shareId || '';
    studio.refs = (record.references || []).map((r) => Object.assign({}, r));
    studio.removedPaths = [];
    studio.messages = [];
  }

  async function loadStudioEdit(showError) {
    if (!studio.editId) return true;
    try {
      const record = await Cloud.get(studio.editId);
      if (!record) {
        if (showError) toast(t('Assistant not found.', 'المساعد غير موجود.'));
        return false;
      }
      fillStudioForm(record);
      return true;
    } catch (error) {
      if (showError) toast(error && error.message ? error.message : t('Could not load this assistant.', 'تعذر تحميل هذا المساعد.'));
      return false;
    }
  }

  async function handleFiles(fileList) {
    if (!studio) return;
    syncStudioForm();
    const files = Array.from(fileList || []);
    if (!files.length) return;
    for (const file of files) {
      if (studio.refs.length >= MAX_FILES) { toast(t('You can attach up to ' + MAX_FILES + ' files.', 'يمكنك إرفاق حتى ' + MAX_FILES + ' ملفات.')); break; }
      if (!isAccepted(file)) { toast(t('Unsupported file type: ', 'نوع ملف غير مدعوم: ') + file.name); continue; }
      if (file.size > MAX_MB * 1024 * 1024) { toast(t('This file is larger than ' + MAX_MB + ' MB: ', 'هذا الملف أكبر من ' + MAX_MB + ' ميغابايت: ') + file.name); continue; }
      toast(t('Reading ', 'جارٍ قراءة ') + file.name + '…');
      const text = await extractText(file);
      const ref = {
        id: 'f-' + Math.random().toString(36).slice(2, 10), name: file.name, size: file.size, type: file.type || '',
        text: text, extraction: text ? 'ready' : 'unavailable', file: file
      };
      studio.refs.push(ref);
    }
    renderStudioFiles();
    updateStudioPreview();
  }

  async function saveStudio() {
    if (!studio || studio.saving) return;
    syncStudioForm();
    const f = studio.form;
    if (!f.name.trim()) { toast(t('Add an assistant name first.', 'أضف اسم المساعد أولاً.')); const el = root.querySelector('[name="name"]'); if (el) el.focus(); return; }
    if (f.persona === 'custom' && !f.personaCustom.trim()) { toast(t('Describe the custom persona.', 'صف الشخصية المخصصة.')); const el = root.querySelector('[name="personaCustom"]'); if (el) el.focus(); return; }
    if (f.task === 'custom' && !f.taskCustom.trim()) { toast(t('Describe the custom task.', 'صف المهمة المخصصة.')); const el = root.querySelector('[name="taskCustom"]'); if (el) el.focus(); return; }
    if (f.instructions.trim().length < 10) { toast(t('Write at least 10 characters of instructions.', 'اكتب 10 أحرف على الأقل من التعليمات.')); const el = root.querySelector('[name="instructions"]'); if (el) el.focus(); return; }
    if (!f.modelId) { toast(t('Choose a model.', 'اختر نموذجاً.')); return; }
    if (Cloud.mode === 'cloud' && !Cloud.currentUser()) { toast(t('Sign in to save to the cloud.', 'سجّل الدخول للحفظ في السحابة.')); renderStudioMode(); const panel = document.getElementById('studioModePanel'); if (panel) panel.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
    const btn = document.getElementById('studioSaveBtn');
    const status = document.getElementById('studioSaveStatus');
    studio.saving = true;
    if (btn) btn.disabled = true;
    if (status) status.textContent = t('Saving…', 'جارٍ الحفظ…');
    const a = studioPreviewData();
    const payload = Object.assign({}, a, {
      id: studio.savedId || '', shared: studio.shared, shareId: studio.shareId,
      references: studio.refs.map((r) => Object.assign({}, r, { file: r.file }))
    });
    try {
      const saved = await Cloud.save(payload, {
        removedPaths: studio.removedPaths,
        onProgress: (pct, fileName) => { if (status) status.textContent = fileName ? t('Uploading ', 'جارٍ رفع ') + fileName + ' (' + pct + '%)' : (pct >= 100 ? t('Finishing…', 'جارٍ الإنهاء…') : t('Saving…', 'جارٍ الحفظ…')); }
      });
      studio.savedId = saved.id;
      studio.editId = saved.id;
      studio.shared = !!saved.shared;
      studio.shareId = saved.shareId || '';
      studio.refs = (saved.references || []).map((r) => Object.assign({}, r));
      studio.removedPaths = [];
      studio.form.starterRaw = (saved.starterPrompts || []).join('\n');
      try { window.history.replaceState(null, '', '/pages/studio.html?edit=' + encodeURIComponent(saved.id)); } catch (error) { /* ignore */ }
      renderStudioFiles();
      renderStudioShare();
      updateStudioPreview();
      if (status) status.textContent = Cloud.mode === 'cloud' ? t('Saved to the cloud.', 'تم الحفظ في السحابة.') : t('Saved in this browser.', 'تم الحفظ في هذا المتصفح.');
      toast(t('Assistant saved.', 'تم حفظ المساعد.'));
      const saveBtn = document.getElementById('studioSaveBtn');
      if (saveBtn) saveBtn.querySelector('span').textContent = t('Update assistant', 'تحديث المساعد');
    } catch (error) {
      if (status) status.textContent = '';
      toast((error && error.message) ? error.message : t('The assistant could not be saved.', 'تعذر حفظ المساعد.'));
    } finally {
      studio.saving = false;
      if (btn) btn.disabled = false;
    }
  }

  async function shareStudio() {
    if (!studio || !studio.savedId) { toast(t('Save the assistant first.', 'احفظ المساعد أولاً.')); return; }
    try {
      const shareId = await Cloud.share(studio.savedId);
      studio.shareId = shareId;
      studio.shared = true;
      renderStudioShare();
      toast(t('Share link created.', 'تم إنشاء رابط المشاركة.'));
    } catch (error) { toast(error && error.message ? error.message : t('Could not create the share link.', 'تعذر إنشاء رابط المشاركة.')); }
  }

  async function unshareStudio() {
    if (!studio || !studio.savedId) return;
    try {
      await Cloud.unshare(studio.savedId);
      studio.shared = false;
      renderStudioShare();
      toast(t('Sharing stopped.', 'تم إيقاف المشاركة.'));
    } catch (error) { toast(error && error.message ? error.message : t('Could not stop sharing.', 'تعذر إيقاف المشاركة.')); }
  }

  function bindStudioDelegates() {
    if (studioBound || !root) return;
    studioBound = true;

    root.addEventListener('input', (event) => {
      if (!studio || !event.target.closest('#studioForm')) return;
      syncStudioForm();
      updateStudioPreview();
    });
    root.addEventListener('change', async (event) => {
      if (!studio) return;
      if (event.target.id === 'studioFiles') { await handleFiles(event.target.files); event.target.value = ''; return; }
      if (event.target.name === 'persona') {
        const wrap = document.getElementById('studioPersonaCustomWrap');
        if (wrap) wrap.hidden = event.target.value !== 'custom';
      }
      if (event.target.name === 'task') {
        const wrap = document.getElementById('studioTaskCustomWrap');
        if (wrap) wrap.hidden = event.target.value !== 'custom';
      }
      if (event.target.closest('#studioForm')) { syncStudioForm(); updateStudioPreview(); }
    });
    root.addEventListener('click', async (event) => {
      if (!studio) return;
      const tgt = event.target;
      const aiChip = tgt.closest('[data-ai-mode]');
      if (aiChip) {
        event.preventDefault();
        if (!AI || !aiInfo.configured) return;
        AI.setMode(aiChip.getAttribute('data-ai-mode'));
        refreshAiModeUi();
        return;
      }
      if (tgt.closest('[data-studio-signout]')) { event.preventDefault(); try { await Cloud.signOut(); } catch (error) { /* ignore */ } toast(t('Signed out.', 'تم تسجيل الخروج.')); return; }
      if (tgt.closest('[data-studio-google]')) {
        event.preventDefault();
        try { await Cloud.signInWithGoogle(); toast(t('Signed in.', 'تم تسجيل الدخول.')); }
        catch (error) { toast(t('Sign-in failed: ', 'فشل تسجيل الدخول: ') + (error && error.message ? error.message : '')); }
        return;
      }
      if (tgt.closest('[data-studio-email-link]')) {
        event.preventDefault();
        const input = document.getElementById('studioEmail');
        const email = input ? input.value.trim() : '';
        try { await Cloud.sendSignInLink(email); toast(t('Sign-in link sent. Check your inbox.', 'تم إرسال رابط الدخول. تحقق من بريدك.')); }
        catch (error) { toast(t('Could not send the link: ', 'تعذر إرسال الرابط: ') + (error && error.message ? error.message : '')); }
        return;
      }
      const removeBtn = tgt.closest('[data-ref-remove]');
      if (removeBtn) {
        event.preventDefault();
        const index = Number(removeBtn.getAttribute('data-ref-remove'));
        const ref = studio.refs[index];
        if (ref) { if (ref.path) studio.removedPaths.push(ref.path); studio.refs.splice(index, 1); }
        renderStudioFiles(); updateStudioPreview();
        return;
      }
      if (tgt.closest('[data-studio-save]')) { event.preventDefault(); await saveStudio(); return; }
      if (tgt.closest('[data-studio-share]')) { event.preventDefault(); await shareStudio(); return; }
      if (tgt.closest('[data-studio-unshare]')) { event.preventDefault(); await unshareStudio(); return; }
      if (tgt.closest('[data-studio-copy]')) {
        event.preventDefault();
        const input = document.getElementById('studioShareLink');
        const url = input ? input.value : shareUrl(studio.shareId);
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(() => toast(t('Link copied.', 'تم نسخ الرابط.')), () => toast(t('Copy the link from the box.', 'انسخ الرابط من الحقل.'))); }
        else toast(t('Copy the link from the box.', 'انسخ الرابط من الحقل.'));
        return;
      }
      if (tgt.closest('[data-copy-prompt]')) {
        event.preventDefault();
        const text = promptText();
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(() => toast(t('Prompt copied.', 'تم نسخ الموجّه.')), () => toast(t('Copy the prompt from the box.', 'انسخ الموجّه من الصندوق.'))); }
        else toast(t('Copy the prompt from the box.', 'انسخ الموجّه من الصندوق.'));
        return;
      }
      const starter = tgt.closest('[data-starter]');
      if (starter) {
        event.preventDefault();
        const input = document.getElementById('studioTestInput');
        if (input) { input.value = starter.getAttribute('data-starter'); input.focus(); }
      }
    });
    root.addEventListener('submit', async (event) => {
      if (!studio) return;
      if (event.target.id === 'studioTestForm') {
        event.preventDefault();
        if (!studio || studio.testing) return;
        const input = document.getElementById('studioTestInput');
        const text = input ? input.value.trim() : '';
        if (!text) return;
        syncStudioForm();
        const data = studioPreviewData();
        const who = data.name || t('Assistant', 'المساعد');
        const history = studio.messages.slice();
        if (data.greeting && !studio.messages.length) studio.messages.push({ role: 'assistant', name: who, text: data.greeting });
        studio.messages.push({ role: 'user', name: t('You', 'أنت'), text: text });
        if (input) input.value = '';
        if (aiMode() === 'live') {
          const pending = { role: 'assistant', name: who, text: t('Thinking…', 'جارٍ التفكير…'), pending: true };
          studio.testing = true;
          studio.messages.push(pending);
          updateStudioPreview();
          try {
            const result = await AI.chat(chatPayload(Object.assign({}, data, { references: studio.refs }), text, history));
            const index = studio.messages.indexOf(pending);
            if (index >= 0) studio.messages.splice(index, 1);
            if (result.ok) studio.messages.push({ role: 'assistant', name: who, text: result.reply });
            else studio.messages.push({ role: 'assistant', name: who, text: aiErrorText(result.code), error: true });
          } catch (error) {
            const index = studio.messages.indexOf(pending);
            if (index >= 0) studio.messages.splice(index, 1);
            studio.messages.push({ role: 'assistant', name: who, text: aiErrorText('network_error'), error: true });
          } finally {
            studio.testing = false;
            updateStudioPreview();
          }
          return;
        }
        studio.messages.push({ role: 'assistant', name: who, text: demoReply(Object.assign({}, data, { references: studio.refs }), text) });
        updateStudioPreview();
        return;
      }
      if (event.target.id === 'studioForm') { event.preventDefault(); await saveStudio(); }
    });
    // Drag and drop
    root.addEventListener('dragover', (event) => {
      const zone = event.target.closest && event.target.closest('[data-dropzone]');
      if (zone) { event.preventDefault(); zone.classList.add('is-drag'); }
    });
    root.addEventListener('dragleave', (event) => {
      const zone = event.target.closest && event.target.closest('[data-dropzone]');
      if (zone) zone.classList.remove('is-drag');
    });
    root.addEventListener('drop', async (event) => {
      const zone = event.target.closest && event.target.closest('[data-dropzone]');
      if (!zone) return;
      event.preventDefault(); zone.classList.remove('is-drag');
      if (event.dataTransfer && event.dataTransfer.files) await handleFiles(event.dataTransfer.files);
    });
  }

  async function initStudio() {
    await Cloud.init();
    await refreshAiInfo();
    let user = Cloud.currentUser();
    let editId = NX.param('edit') || '';
    let pending = false;
    if (Cloud.mode === 'cloud') {
      // Finish an email sign-in link if the page was opened from one.
      try {
        if (/[?&](oobCode|signin)=/.test(window.location.search)) {
          const linked = await Cloud.completeEmailLink();
          if (linked) { user = linked; toast(t('Signed in.', 'تم تسجيل الدخول.')); }
        }
      } catch (error) { toast(error && error.message ? error.message : t('Sign-in link error.', 'خطأ في رابط الدخول.')); }
    }
    studio = { editId: editId, savedId: editId, shared: false, shareId: '', refs: [], removedPaths: [], messages: [], saving: false, testing: false, form: defaultForm() };
    if (editId && (Cloud.mode !== 'cloud' || Cloud.currentUser())) {
      const ok = await loadStudioEdit(false);
      if (!ok) { studio.editId = ''; studio.savedId = ''; }
    } else if (editId && Cloud.mode === 'cloud' && !Cloud.currentUser()) {
      pending = true;
      toast(t('Sign in to open and edit this assistant.', 'سجّل الدخول لفتح هذا المساعد وتعديله.'));
    }
    root.classList.remove('page-loading');
    bindStudioDelegates();
    renderStudioAll();
    Cloud.onAuth(async (account) => {
      if (!studio || !document.getElementById('studioModePanel')) return;
      renderStudioMode();
      if (pending && account) {
        pending = false;
        const ok = await loadStudioEdit(true);
        if (ok) { root.innerHTML = studioShell(studio); renderStudioMode(); renderStudioFiles(); refreshAiModeUi(); updateStudioPreview(); renderStudioShare(); }
      }
    });
    updateMeta(t('NEXORA AI Studio — Build your own AI assistant', 'استوديو NEXORA AI — اصنع مساعدك الذكي'), t('Build a custom AI assistant without code: choose a persona, task, instructions, reference files and model, then test and share it.', 'اصنع مساعد ذكاء اصطناعي مخصصاً دون برمجة: اختر الشخصية والمهمة والتعليمات والملفات المرجعية والنموذج، ثم جرّبه وشاركه.'));
  }

  function updateMeta(title, description) {
    if (window.NXI18n && window.NXI18n.isAr) { title = window.NXI18n.tr(title); if (description) description = window.NXI18n.tr(description); }
    document.title = title;
    const set = (selector, attr, value) => { const el = document.querySelector(selector); if (el) el.setAttribute(attr, value); };
    if (description) set('meta[name="description"]', 'content', description);
    set('meta[property="og:title"]', 'content', title);
    if (description) set('meta[property="og:description"]', 'content', description);
  }

  /* ====================================================================== */
  /* PUBLIC SHARED ASSISTANT PAGE                                            */
  /* ====================================================================== */
  async function initAssistant() {
    await Cloud.init();
    await refreshAiInfo();
    root.classList.remove('page-loading');
    const shareId = NX.param('share') || '';
    const record = shareId ? await Cloud.getShared(shareId) : null;
    if (!record) {
      root.innerHTML = '<div class="container studio-page"><div class="empty-state"><span class="icon-tile">' + ic('alert') + '</span><h3>' + e(t('This assistant link is not available', 'رابط المساعد هذا غير متاح')) + '</h3><p>' + e(t('The link may be wrong, or sharing may have been stopped.', 'قد يكون الرابط خطأً، أو ربما أُوقفت المشاركة.')) + '</p><a class="btn btn-primary" href="/pages/studio.html">' + e(t('Open AI Studio', 'افتح استوديو الذكاء الاصطناعي')) + ic('arrow-right', 'icon icon-sm') + '</a></div></div>';
      updateMeta(t('Assistant not found — NEXORA AI Studio', 'المساعد غير موجود — استوديو NEXORA AI'), t('This shared assistant link is not available.', 'رابط المساعد المشترك هذا غير متاح.'));
      return;
    }
    const model = modelById(record.modelId);
    const modelUrl = model && model.website ? model.website : '';
    const assistant = Object.assign({}, record, { references: [] });
    const state = { messages: [], name: record.name || t('Assistant', 'المساعد'), testing: false };

    function draw() {
      root.innerHTML = '<div class="container studio-page">' +
        '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">' + e(t('Home', 'الرئيسية')) + '</a><span aria-hidden="true">/</span><a href="/pages/studio.html">' + e(t('AI Studio', 'استوديو الذكاء الاصطناعي')) + '</a><span aria-hidden="true">/</span><span aria-current="page">' + e(t('Shared assistant', 'مساعد مشترك')) + '</span></nav>' +
        (Cloud.mode === 'local' ? '<div class="notice notice-lime studio-mode-note">' + ic('info', 'icon icon-sm') + '<span>' + e(t('Local demo preview: this page reads from this browser only.', 'معاينة تجريبية محلية: تقرأ هذه الصفحة من هذا المتصفح فقط.')) + '</span></div>' : '') +
        '<div class="studio-share-layout">' +
          '<section class="studio-card studio-share-profile">' +
            '<div class="studio-preview-top"><span class="studio-avatar large">' + e(monogram(state.name)) + '</span><div><span class="badge badge-lime">' + e(t('Shared assistant', 'مساعد مشترك')) + '</span><h1>' + e(state.name) + '</h1><p class="lead">' + e(record.personaLabel || record.persona || '') + ' · ' + e(record.taskLabel || record.task || '') + '</p></div></div>' +
            (record.greeting ? '<div class="studio-greeting">' + e(record.greeting) + '</div>' : '') +
            '<dl class="studio-facts studio-facts-wide">' +
              '<div><dt>' + e(t('Task', 'المهمة')) + '</dt><dd>' + e(record.taskLabel || record.task || '—') + '</dd></div>' +
              '<div><dt>' + e(t('Model', 'النموذج')) + '</dt><dd>' + (model ? e(model.name) + ' ' + pricingBadge(model.pricing) : e(record.modelName || '—')) + '</dd></div>' +
              '<div><dt>' + e(t('Persona', 'الشخصية')) + '</dt><dd>' + e(record.personaLabel || record.persona || '—') + '</dd></div>' +
              '<div><dt>' + e(t('Updated', 'آخر تحديث')) + '</dt><dd>' + e(formatDate(record.updatedAt)) + '</dd></div>' +
            '</dl>' +
            (record.starterPrompts && record.starterPrompts.length ? '<h3 class="studio-subtitle">' + e(t('Starter prompts', 'موجّهات البداية')) + '</h3><div class="studio-starters">' + record.starterPrompts.map((s) => '<button type="button" class="starter-chip" data-assistant-starter="' + e(s) + '">' + e(s) + '</button>').join('') + '</div>' : '') +
            '<div class="studio-share-note">' + ic('lock', 'icon icon-sm') + '<span>' + e(t('Private instructions and reference files are not shown on this public page.', 'التعليمات الخاصة والملفات المرجعية لا تظهر في هذه الصفحة العامة.')) + '</span></div>' +
            '<div class="btn-row"><a class="btn btn-primary" href="/pages/studio.html">' + ic('sparkles', 'icon icon-sm') + ' ' + e(t('Build your own assistant', 'اصنع مساعدك الخاص')) + '</a>' + (modelUrl ? '<a class="btn btn-secondary" href="' + e(modelUrl) + '" target="_blank" rel="noopener">' + e(t('Open', 'افتح')) + ' ' + e(model.name) + ic('external', 'icon icon-sm') + '</a>' : '') + '</div>' +
          '</section>' +
          '<section class="studio-card studio-chat-card">' +
            '<div class="studio-card-head"><span class="eyebrow">' + e(t('Test', 'تجربة')) + '</span><h2>' + e(t('Try the assistant', 'جرّب المساعد')) + '</h2></div>' +
            '<div id="assistantAiMode"></div>' +
            '<div id="assistantChat">' + chatHtml(state.messages, 'assistant', record.starterPrompts) + '</div>' +
            '<form class="studio-test-form" id="assistantTestForm" novalidate><label class="sr-only" for="assistantTestInput">' + e(t('Message', 'الرسالة')) + '</label><input class="input" id="assistantTestInput" type="text" maxlength="400" placeholder="' + e(t('Ask the assistant something…', 'اسأل المساعد شيئاً…')) + '" autocomplete="off"><button class="btn btn-primary btn-sm" type="submit" id="assistantTestSend">' + ic('arrow-right', 'icon icon-sm') + ' ' + e(t('Send', 'أرسل')) + '</button></form>' +
          '</section>' +
        '</div>' +
      '</div>';
      refreshAiModeUi();
      const form = document.getElementById('assistantTestForm');
      const input = document.getElementById('assistantTestInput');
      const drawChat = () => {
        const chat = document.getElementById('assistantChat');
        if (chat) { chat.innerHTML = chatMessagesHtml(state.messages, state.name); chat.scrollTop = chat.scrollHeight; }
        const send = document.getElementById('assistantTestSend');
        if (send) send.disabled = state.testing;
      };
      if (form) form.addEventListener('submit', async (event) => {
        event.preventDefault();
        if (state.testing) return;
        const text = input ? input.value.trim() : '';
        if (!text) return;
        const history = state.messages.slice();
        if (record.greeting && !state.messages.length) state.messages.push({ role: 'assistant', name: state.name, text: record.greeting });
        state.messages.push({ role: 'user', name: t('You', 'أنت'), text: text });
        if (input) input.value = '';
        if (aiMode() === 'live') {
          const pending = { role: 'assistant', name: state.name, text: t('Thinking…', 'جارٍ التفكير…'), pending: true };
          state.testing = true;
          state.messages.push(pending);
          drawChat();
          try {
            const result = await AI.chat(chatPayload(assistant, text, history));
            const index = state.messages.indexOf(pending);
            if (index >= 0) state.messages.splice(index, 1);
            if (result.ok) state.messages.push({ role: 'assistant', name: state.name, text: result.reply });
            else state.messages.push({ role: 'assistant', name: state.name, text: aiErrorText(result.code), error: true });
          } catch (error) {
            const index = state.messages.indexOf(pending);
            if (index >= 0) state.messages.splice(index, 1);
            state.messages.push({ role: 'assistant', name: state.name, text: aiErrorText('network_error'), error: true });
          } finally {
            state.testing = false;
            drawChat();
          }
          return;
        }
        state.messages.push({ role: 'assistant', name: state.name, text: demoReply(assistant, text) });
        drawChat();
      });
      root.addEventListener('click', (event) => {
        const aiChip = event.target.closest('[data-ai-mode]');
        if (aiChip) {
          event.preventDefault();
          if (!AI || !aiInfo.configured) return;
          AI.setMode(aiChip.getAttribute('data-ai-mode'));
          refreshAiModeUi();
          return;
        }
        const starter = event.target.closest('[data-assistant-starter]');
        if (!starter) return;
        event.preventDefault();
        if (input) { input.value = starter.getAttribute('data-assistant-starter'); input.focus(); }
      });
    }
    draw();
    updateMeta(state.name + ' — NEXORA AI Studio', t('A custom AI assistant created with NEXORA AI Studio.', 'مساعد ذكاء اصطناعي مخصص أُنشئ بواسطة استوديو NEXORA AI.'));
  }

  /* ====================================================================== */
  /* OWNER ADMIN PAGE (/admin/studio.html)                                   */
  /* ====================================================================== */
  let adminRoot = null;
  let adminState = null;
  let adminBound = false;

  function adminShell() {
    const user = Cloud.currentUser();
    const local = adminState.localPreview || Cloud.mode !== 'cloud';
    const owner = Cloud.isOwner(user);
    const list = adminState.list || [];
    const shared = list.filter((a) => a.shared).length;
    const refs = list.reduce((sum, a) => sum + (Array.isArray(a.references) ? a.references.length : 0), 0);
    const filtered = list.filter((a) => {
      const q = adminState.q.toLowerCase();
      return !q || [a.name, a.ownerEmail, a.task, a.taskLabel, a.modelName, a.instructions].join(' ').toLowerCase().indexOf(q) !== -1;
    });
    const cards = filtered.map((a) => {
      const refHtml = (a.references || []).length
        ? '<ul class="studio-admin-refs">' + a.references.map((r) => '<li><span>' + e(r.name) + ' <small>' + sizeLabel(r.size) + '</small></span>' + (r.path ? '<button type="button" class="btn btn-ghost btn-sm" data-admin-download="' + e(r.path) + '">' + ic('download', 'icon icon-sm') + ' Download</button>' : '') + '</li>').join('') + '</ul>'
        : '<p class="small muted">No reference files.</p>';
      return '<article class="studio-admin-card">' +
        '<div class="studio-admin-card-head"><div><div class="studio-admin-tags">' + (a.shared ? '<span class="badge badge-lime">Shared</span>' : '<span class="badge badge-outline">Private</span>') + '<span class="badge badge-outline">' + e(a.taskLabel || a.task || 'No task') + '</span></div><h3>' + e(a.name || 'Untitled assistant') + '</h3><p class="small muted">' + e(a.ownerEmail || 'local-demo') + ' · updated ' + e(formatDate(a.updatedAt)) + '</p></div>' +
        '<div class="studio-admin-actions">' +
          (a.shared && a.shareId ? '<a class="btn btn-secondary btn-sm" href="/pages/assistant.html?share=' + encodeURIComponent(a.shareId) + '" target="_blank" rel="noopener">' + ic('external', 'icon icon-sm') + ' Open share</a><button type="button" class="btn btn-ghost btn-sm" data-admin-copy="' + e(shareUrl(a.shareId)) + '">' + ic('link', 'icon icon-sm') + ' Copy link</button>' : '') +
          '<a class="btn btn-secondary btn-sm" href="/pages/studio.html?edit=' + encodeURIComponent(a.id) + '">' + ic('edit', 'icon icon-sm') + ' Edit</a>' +
          '<button type="button" class="btn btn-ghost btn-sm danger" data-admin-delete="' + e(a.id) + '">' + ic('trash', 'icon icon-sm') + ' Delete</button>' +
        '</div></div>' +
        '<div class="studio-admin-grid">' +
          '<div><h4>Persona</h4><p>' + e(a.personaLabel || a.persona || '—') + '</p><h4>Model</h4><p>' + e(a.modelName || a.modelId || '—') + '</p><h4>Greeting</h4><p>' + e(a.greeting || '—') + '</p></div>' +
          '<div><h4>Private instructions</h4><p class="studio-admin-pre">' + e(a.instructions || '—') + '</p></div>' +
          '<div><h4>References (' + (a.references || []).length + ')</h4>' + refHtml + '</div>' +
        '</div>' +
      '</article>';
    }).join('');
    let body;
    if (Cloud.mode !== 'cloud') {
      if (!adminState.localPreview) {
        body = '<div class="studio-admin-signin studio-card"><span class="icon-tile lime">' + ic('lock') + '</span><h2>Cloud storage is not configured yet</h2><p class="small muted">Fill the Firebase config in <code>assets/js/cloud-config.js</code> and apply the rules in <code>firebase/</code> to turn on owner sign-in and shared cloud storage.</p><div class="notice notice-lime">' + ic('info', 'icon icon-sm') + '<span><strong>Local preview is not private.</strong> It reads assistants saved in this browser only. Anyone with access to this browser profile can see them.</span></div><div class="btn-row"><button type="button" class="btn btn-primary" data-admin-local>' + ic('eye', 'icon icon-sm') + ' Open local preview</button><a class="btn btn-secondary" href="/pages/studio.html">Open AI Studio</a></div></div>';
      } else {
        body = '<div class="notice notice-lime studio-admin-local-note">' + ic('info', 'icon icon-sm') + '<span><strong>Local preview only.</strong> This list is not cloud storage and not secure. Only the owner should see real customer data. Configure Firebase for a private admin.</span></div>' +
          '<div class="stat-grid">' + stat('Total assistants', list.length) + stat('Shared links', shared) + stat('Reference files', refs) + '</div>' +
          '<div class="admin-toolbar" style="margin-top:18px"><div class="input-wrap">' + ic('search', 'icon') + '<input class="input" id="studioAdminSearch" type="search" placeholder="Search by name, owner, task or instruction" value="' + e(adminState.q) + '"></div><a class="btn btn-primary btn-sm" href="/pages/studio.html">' + ic('plus', 'icon icon-sm') + ' New assistant</a></div>' +
          (cards || '<div class="empty-state"><span class="icon-tile">' + ic('inbox') + '</span><h3>No assistants yet</h3><p>Create one in AI Studio. In local preview it will appear here.</p></div>');
      }
    } else if (!owner) {
      if (!user) {
        body = '<div class="studio-admin-signin studio-card"><span class="icon-tile lime">' + ic('lock') + '</span><h2>Owner sign-in</h2><p class="small muted">Only <strong>' + e(Cloud.ownerEmail) + '</strong> can open this admin. Your sign-in is checked by Firebase Auth and by the Firestore rules.</p>' +
          (adminState.error ? '<div class="notice notice-error">' + ic('alert', 'icon icon-sm') + '<span>' + e(adminState.error) + '</span></div>' : '') +
          '<button type="button" class="btn btn-primary btn-block" data-admin-google>Continue with Google</button>' +
          '<div class="studio-admin-divider"><span>or</span></div>' +
          '<div class="field"><label for="adminOwnerEmail">Owner email</label><input class="input" id="adminOwnerEmail" type="email" value="' + e(Cloud.ownerEmail) + '" readonly></div>' +
          '<button type="button" class="btn btn-secondary btn-block" data-admin-email-link>Send sign-in link to my email</button>' +
          '<p class="small muted">The link signs in ' + e(Cloud.ownerEmail) + ' without a password. Allow the site domain in Firebase Auth → Settings → Authorized domains.</p></div>';
      } else {
        body = '<div class="studio-admin-signin studio-card"><span class="icon-tile">' + ic('shield') + '</span><h2>Access denied</h2><p class="small muted">You are signed in as <strong>' + e(user.email || '') + '</strong>. This admin is restricted to <strong>' + e(Cloud.ownerEmail) + '</strong>.</p><div class="btn-row"><button type="button" class="btn btn-primary" data-admin-signout>Sign out</button><a class="btn btn-secondary" href="/pages/studio.html">Back to AI Studio</a></div></div>';
      }
    } else {
      body = (adminState.error ? '<div class="notice notice-error">' + ic('alert', 'icon icon-sm') + '<span>' + e(adminState.error) + '</span></div>' : '') +
        '<div class="stat-grid">' + stat('Total assistants', list.length) + stat('Shared links', shared) + stat('Reference files', refs) + '</div>' +
        '<div class="admin-toolbar" style="margin-top:18px"><div class="input-wrap">' + ic('search', 'icon') + '<input class="input" id="studioAdminSearch" type="search" placeholder="Search by name, owner, task or instruction" value="' + e(adminState.q) + '"></div><a class="btn btn-primary btn-sm" href="/pages/studio.html">' + ic('plus', 'icon icon-sm') + ' New assistant</a><button type="button" class="btn btn-secondary btn-sm" data-admin-refresh>' + ic('refresh', 'icon icon-sm') + ' Refresh</button></div>' +
        (adminState.loading ? '<div class="page-loading"><span class="spinner"></span><p>Loading assistants…</p></div>' : (cards || '<div class="empty-state"><span class="icon-tile">' + ic('inbox') + '</span><h3>No assistants yet</h3><p>Assistants created in AI Studio will appear here after you sign in with ' + e(Cloud.ownerEmail) + '.</p></div>'));
    }
    const header = '<div class="studio-admin-bar"><a class="brand" href="/"><svg class="mark" viewBox="0 0 104 84" aria-hidden="true"><rect x="78" y="6" width="18" height="18" rx="5" fill="#B7D96B"/><path d="M12 32 C24 14 44 16 55 33 C64 47 74 53 90 36" fill="none" stroke="currentColor" stroke-width="12" stroke-linecap="round"/><path d="M12 70 V53 C12 37 28 35 39 47 C50 60 60 74 76 72 C83 71 88 66 92 60" fill="none" stroke="#B7D96B" stroke-width="12" stroke-linecap="round"/></svg><span class="brand-word">NEXORA <em>AI</em></span></a>' +
      '<span class="badge ' + (owner ? 'badge-lime' : 'badge-outline') + '">' + (local ? 'Local preview' : (owner ? 'Owner admin' : 'Restricted')) + '</span>' +
      '<div class="studio-admin-bar-actions"><a class="btn btn-secondary btn-sm" href="/pages/studio.html">' + ic('sparkles', 'icon icon-sm') + ' AI Studio</a><a class="btn btn-secondary btn-sm" href="/admin/">Main admin</a>' + (user ? '<button type="button" class="btn btn-ghost btn-sm" data-admin-signout>Sign out</button>' : '') + '</div></div>';
    const title = '<div class="studio-admin-head"><div><span class="admin-kicker">NEXORA AI STUDIO · Admin</span><h1>AI Assistants</h1><p class="lead">Review every assistant saved in the Studio. Only the owner account can read these records.</p></div>' + (user && owner ? '<p class="small muted">Signed in as <strong>' + e(user.email) + '</strong></p>' : '') + '</div>';
    adminRoot.innerHTML = header + '<div class="container studio-admin-main">' + title + body + '</div>';
  }
  function stat(label, value) { return '<div class="admin-stat lime"><span class="stat-icon">' + ic('layers') + '</span><strong class="stat-value">' + e(String(value)) + '</strong><span class="stat-label">' + e(label) + '</span></div>'; }

  function bindAdminDelegates() {
    if (adminBound || !adminRoot) return;
    adminBound = true;
    adminRoot.addEventListener('input', (event) => {
      if (event.target.id === 'studioAdminSearch') { adminState.q = event.target.value; drawAdmin(); const input = document.getElementById('studioAdminSearch'); if (input) { input.focus(); const v = input.value; input.value = ''; input.value = v; } }
    });
    adminRoot.addEventListener('click', async (event) => {
      const tgt = event.target;
      if (tgt.closest('[data-admin-local]')) { adminState.localPreview = true; await loadAdminList(); return; }
      if (tgt.closest('[data-admin-google]')) {
        try { await Cloud.signInWithGoogle(); }
        catch (error) { adminState.error = error && error.message ? error.message : 'Google sign-in failed.'; drawAdmin(); }
        return;
      }
      if (tgt.closest('[data-admin-email-link]')) {
        try { await Cloud.sendSignInLink(Cloud.ownerEmail); adminState.error = 'Sign-in link sent to ' + Cloud.ownerEmail + '. Open the link in this browser to finish.'; }
        catch (error) { adminState.error = error && error.message ? error.message : 'Could not send the link.'; }
        drawAdmin(); return;
      }
      if (tgt.closest('[data-admin-signout]')) { try { await Cloud.signOut(); } catch (error) { /* ignore */ } adminState.list = []; adminState.error = ''; drawAdmin(); return; }
      if (tgt.closest('[data-admin-refresh]')) { await loadAdminList(); return; }
      if (tgt.closest('[data-admin-copy]')) {
        const url = tgt.closest('[data-admin-copy]').getAttribute('data-admin-copy');
        if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(url).then(() => toast('Link copied.'), () => toast('Copy the link from the address bar.')); }
        return;
      }
      if (tgt.closest('[data-admin-download]')) {
        const path = tgt.closest('[data-admin-download]').getAttribute('data-admin-download');
        if (Cloud.mode !== 'cloud') { toast('File downloads are available in cloud mode only.'); return; }
        try { const url = await Cloud.downloadUrl(path); if (url) window.open(url, '_blank', 'noopener'); else toast('Could not create a download link.'); }
        catch (error) { toast('Could not create a download link.'); }
        return;
      }
      if (tgt.closest('[data-admin-delete]')) {
        const id = tgt.closest('[data-admin-delete]').getAttribute('data-admin-delete');
        if (!window.confirm('Delete this assistant and its reference files? This cannot be undone.')) return;
        try { await Cloud.remove(id); toast('Assistant deleted.'); await loadAdminList(); }
        catch (error) { adminState.error = error && error.message ? error.message : 'Could not delete the assistant.'; drawAdmin(); }
      }
    });
  }

  async function loadAdminList() {
    if (!adminRoot || !adminState) return;
    adminState.loading = true; adminState.error = ''; drawAdmin();
    try {
      adminState.list = Cloud.mode === 'cloud' ? await Cloud.listAll() : await Cloud.listAll();
    } catch (error) { adminState.list = []; adminState.error = error && error.message ? error.message : 'Could not load assistants.'; }
    adminState.loading = false; drawAdmin();
  }
  function drawAdmin() { if (adminRoot && adminState) adminShell(); }

  async function initStudioAdmin(target) {
    adminRoot = target;
    await Cloud.init();
    adminState = { q: '', list: [], loading: false, error: '', localPreview: Cloud.mode !== 'cloud' };
    bindAdminDelegates();
    if (Cloud.mode === 'cloud') {
      try {
        if (/[?&](oobCode|signin)=/.test(window.location.search)) {
          await Cloud.completeEmailLink(Cloud.ownerEmail);
        }
      } catch (error) { adminState.error = error && error.message ? error.message : 'Email sign-in failed.'; }
    }
    Cloud.onAuth(async (account) => {
      if (!adminState) return;
      if (Cloud.mode === 'cloud') {
        adminState.list = []; adminState.error = '';
        if (account && Cloud.isOwner(account)) { await loadAdminList(); } else { drawAdmin(); }
      }
    });
    if (Cloud.mode === 'local') {
      await loadAdminList();
    } else if (Cloud.isOwner(Cloud.currentUser())) {
      await loadAdminList();
    } else {
      drawAdmin();
    }
  }

  window.NexoraStudio = {
    initStudio: initStudio,
    initAssistant: initAssistant,
    initStudioAdmin: initStudioAdmin
  };
})();
