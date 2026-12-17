/*
  NEXORA AI — language layer (English default, Arabic RTL)
  ---------------------------------------------------------------------------
  - English stays the default. Arabic is enabled only after the visitor uses
    the language switcher, or opens a URL with ?lang=ar.
  - The choice is stored in localStorage (nexora.lang.v1) for this browser.
  - UI text is translated through the dictionary and pattern rules below.
  - Catalog content is translated by assets/js/ar-data.js through
    NXI18n.localizeContent(), so search, filters and compare keep working.
  - This is a front-end language prototype, not a server-side locale router.
*/
(function () {
  'use strict';

  const STORE_KEY = 'nexora.lang.v1';
  const SUPPORTED = ['en', 'ar'];

  function readSaved() {
    try {
      const v = window.localStorage.getItem(STORE_KEY);
      return SUPPORTED.includes(v) ? v : '';
    } catch (error) { return ''; }
  }
  function saveLang(value) {
    try { window.localStorage.setItem(STORE_KEY, value); } catch (error) { /* ignore */ }
  }
  function resolveLang() {
    try {
      const q = new URLSearchParams(window.location.search).get('lang');
      if (SUPPORTED.includes(q)) { saveLang(q); return q; }
    } catch (error) { /* ignore */ }
    return readSaved() || 'en';
  }

  let lang = resolveLang();
  const isAr = () => lang === 'ar';

  /* ------------------------------ dictionary ------------------------------ */
  // Exact English UI strings → Arabic. Catalog text lives in ar-data.js.
  const DICT = {
    /* Shell */
    'Skip to content': 'تخطَّ إلى المحتوى',
    'Home': 'الرئيسية', 'Explore Models': 'استكشف النماذج', 'Experiments': 'التجارب', 'AI Services': 'خدمات الذكاء الاصطناعي',
    'Compare AI': 'قارن الأدوات', 'Resources': 'المصادر', 'About': 'من نحن', 'Contact': 'اتصل بنا', 'Saved Models': 'النماذج المحفوظة',
    'Admin prototype': 'لوحة التحكم التجريبية', 'About NEXORA AI': 'عن NEXORA AI', 'All services': 'كل الخدمات',
    'Explore': 'استكشف', 'Services': 'الخدمات', 'Company': 'الشركة',
    'NEXORA AI home': 'الصفحة الرئيسية لـ NEXORA AI',
    'Announcement': 'إعلان', 'Learn more': 'اعرف المزيد',
    'Primary': 'التنقل الرئيسي', 'Mobile': 'قائمة الهاتف', 'Site menu': 'قائمة الموقع',
    'Search the site': 'ابحث في الموقع', 'Switch colour theme': 'غيّر مظهر الألوان', 'Switch to light theme': 'بدّل إلى المظهر الفاتح',
    'Switch to dark theme': 'بدّل إلى المظهر الداكن', 'Light theme': 'المظهر الفاتح', 'Dark theme': 'المظهر الداكن',
    'Open menu': 'افتح القائمة', 'Close menu': 'أغلق القائمة', 'Request a service': 'اطلب خدمة',
    'Search models, guides and more': 'ابحث في النماذج والأدلة والمزيد',
    'A clear, independent guide to artificial intelligence tools, practical experiments and hands-on help for real work.':
      'دليل واضح ومستقل لأدوات الذكاء الاصطناعي، وتجارب عملية، ومساعدة تطبيقية لعملك.',
    'Discover. Experiment. Create.': 'اكتشف. جرّب. ابتكر.',
    'How we label content': 'كيف نصنّف المحتوى',
    'Prototype data stays in this browser': 'بيانات النسخة التجريبية تبقى في هذا المتصفح',
    'Switch to Arabic': 'التبديل إلى العربية', 'Switch to English': 'Switch to English',
    /* Search */
    'Search NEXORA AI': 'ابحث في NEXORA AI', 'Search models, experiments, guides, services…': 'ابحث في النماذج والتجارب والأدلة والخدمات…',
    'Close search': 'أغلق البحث', 'Search results': 'نتائج البحث', '↑ ↓ to move · Enter to open': '↑ ↓ للتنقل · Enter للفتح',
    'Search the NEXORA AI library': 'ابحث في مكتبة NEXORA AI', 'Try a task, a tool name or a category.': 'جرّب مهمة أو اسم أداة أو تصنيفاً.',
    'Quick links': 'روابط سريعة', 'Search': 'بحث', 'video': 'فيديو', 'image': 'صورة', 'voice': 'صوت', 'coding': 'برمجة', 'compare': 'مقارنة', 'beginner': 'مبتدئ', 'writing': 'كتابة', 'automation': 'أتمتة',
    'Put two or three tools side by side': 'ضع أداتين أو ثلاث أدوات جنباً إلى جنب', 'Recorded demonstrations with steps': 'عروض مسجّلة مع الخطوات',
    'Try a shorter phrase or one of these:': 'جرّب عبارة أقصر أو أحد هذه الخيارات:', 'Model': 'نموذج', 'Experiment': 'تجربة', 'Article': 'مقال', 'Service': 'خدمة', 'Page': 'صفحة',
    'Models': 'النماذج', 'Articles': 'المقالات', 'Pages': 'الصفحات', 'No matches': 'لا توجد نتائج',
    /* Shared actions and cards */
    'Official site': 'الموقع الرسمي', 'View details': 'عرض التفاصيل', 'Recorded demo': 'عرض مسجّل', 'View experiment': 'عرض التجربة',
    'Read article': 'اقرأ المقال', 'Read the feature': 'اقرأ المقال المميز', 'Request service': 'اطلب الخدمة',
    'Starting price (USD)': 'السعر الابتدائي (دولار)', 'On request': 'حسب الطلب', 'Save': 'احفظ', 'Saved': 'محفوظ',
    'Clear filters': 'مسح عوامل التصفية', 'Clear all filters': 'مسح كل عوامل التصفية', 'Clear history': 'مسح السجل',
    'Email address': 'البريد الإلكتروني', 'Subscribe': 'اشترك', 'Newsletter': 'النشرة البريدية',
    'you@company.com': 'name@example.com',
    'Best for': 'الأنسب لـ', 'Editorial opinion': 'رأي تحريري', 'Verified': 'موثّق', 'Editorial': 'تحريري', 'Prototype': 'نسخة تجريبية',
    'Recorded demonstration': 'عرض مسجّل', 'Recorded demo': 'عرض مسجّل', 'Free': 'مجاني', 'Freemium': 'مجاني جزئياً', 'Paid': 'مدفوع',
    /* Home */
    'New': 'جديد', 'AI tools reviewed': 'أداة مدرجة', 'categories': 'تصنيفات', 'recorded experiments': 'تجارب مسجّلة',
    'Discover the': 'اكتشف', 'Future of AI.': 'مستقبل الذكاء الاصطناعي.', 'Explore AI Models': 'استكشف نماذج الذكاء الاصطناعي', 'Discover Experiments': 'اكتشف التجارب',
    'Official links. Clear labels.': 'روابط رسمية وتصنيفات واضحة.', 'Free, Freemium and Paid at a glance': 'مجاني، مجاني جزئياً، ومدفوع بنظرة واحدة',
    'See the method, not just the output': 'شاهد الطريقة، لا النتيجة فقط', 'step-by-step experiments': 'تجارب خطوة بخطوة',
    'Providers covered': 'مزوّدون مشمولون', 'Tools from': 'أدوات من',
    'Featured AI models': 'نماذج مميزة', 'Start with tools that earn their place.': 'ابدأ بأدوات تستحق مكانها.',
    'Four models our editors suggest for a first serious test. Each card links to the official site and a sourced review.':
      'أربعة نماذج يقترحها فريق التحرير لاختبار أول جاد. كل بطاقة تربط بالموقع الرسمي وبمراجعة موثّقة.',
    'Popular categories': 'التصنيفات الشائعة', 'Find the right tool by the job it does.': 'اعثر على الأداة المناسبة حسب المهمة.',
    'Eight categories, one clear map. Browse by what you need to make or solve.': 'ثمانية تصنيفات في خريطة واحدة. تصفّح حسب ما تريد إنجازه.',
    'Open the directory': 'افتح الدليل',
    'Latest AI experiments': 'أحدث التجارب', 'See the method before you try the tool.': 'شاهد المنهجية قبل تجربة الأداة.',
    'Practical demonstrations with the brief, the steps, the tools and an honest note on what is recorded versus live.':
      'عروض عملية تتضمن الموجز والخطوات والأدوات وملاحظة صريحة عمّا هو مسجّل وما هو مباشر.',
    'All experiments': 'كل التجارب',
    'Every experiment on this site is a recorded demonstration. None of them pretends to be a live AI model.':
      'كل تجربة في هذا الموقع عرض مسجّل. ولا واحدة منها تدّعي أنها نموذج ذكاء اصطناعي مباشر.',
    'Recommended tools': 'أدوات مقترحة', 'Editor’s picks, matched to a job.': 'اختيارات المحرر، لكل مهمة.',
    'We do not rank tools by hype. Each pick answers a common starting question, with the trade-offs stated in the review.':
      'لا نرتّب الأدوات حسب الضجيج. كل اختيار يجيب عن سؤال شائع، مع ذكر المقايضات في المراجعة.',
    'How we evaluate tools': 'كيف نقيّم الأدوات',
    'AI services': 'خدمات الذكاء الاصطناعي', 'Turn a tool into an outcome.': 'حوّل الأداة إلى نتيجة.',
    'Practical help from people who use these tools every day. Each service starts with a written scope, a fixed starting price and clear deliverables.':
      'مساعدة عملية من فريق يستخدم هذه الأدوات يومياً. كل خدمة تبدأ بنطاق مكتوب وسعر ابتدائي واضح ومخرجات محددة.',
    'See all services': 'كل الخدمات',
    'Latest articles': 'أحدث المقالات', 'Guides and analysis for people who ship.': 'أدلة وتحليلات لمن ينجزون العمل.',
    'Tutorials, comparisons and plain-English explainers from the NEXORA editorial desk.': 'دروس ومقارنات وشروحات مبسطة من فريق تحرير NEXORA.',
    'Read all resources': 'كل المصادر',
    /* Models directory */
    'Breadcrumb': 'مسار التنقل', 'AI models directory': 'دليل نماذج الذكاء الاصطناعي', 'Explore AI models.': 'استكشف نماذج الذكاء الاصطناعي.',
    'Search models, providers or tasks…': 'ابحث في النماذج أو المزوّدين أو المهام…', 'Filter AI models': 'تصفية النماذج',
    'Search models, providers or tasks': 'ابحث في النماذج أو المزوّدين أو المهام', 'Filter by pricing': 'تصفية حسب السعر',
    'All pricing': 'كل الأسعار', 'Filter by category': 'تصفية حسب التصنيف', 'All models': 'كل النماذج',
    'Sort models': 'ترتيب النماذج', 'Featured order': 'ترتيب الاختيارات', 'Most popular (editorial)': 'الأكثر شيوعاً (تحريري)',
    'Newest added': 'الأحدث إضافة', 'Name A–Z': 'الاسم أ–ي', 'Name Z–A': 'الاسم ي–أ', 'Saved only': 'المحفوظة فقط',
    'Compare models': 'قارن النماذج', 'Sorted by': 'مرتّب حسب', 'editorial popularity': 'ترتيب المحررين', 'newest added': 'الأحدث إضافة', 'name A–Z': 'الاسم أ–ي', 'name Z–A': 'الاسم ي–أ',
    'No saved models match these filters': 'لا توجد نماذج محفوظة تطابق هذه التصفية', 'No models match your search': 'لا توجد نماذج تطابق بحثك',
    'Save models with the heart button, or clear the saved-only filter to see the full directory.': 'احفظ النماذج بزر القلب، أو أزل تصفية المحفوظة لرؤية الدليل كاملاً.',
    'Try a shorter search, a different category or clear the filters to see all tools.': 'جرّب بحثاً أقصر أو تصنيفاً آخر أو امسح عوامل التصفية لرؤية كل الأدوات.',
    'You have reached the end of the directory.': 'وصلت إلى نهاية الدليل.',
    'How to read this directory:': 'كيف تقرأ هذا الدليل:',
    /* Model detail */
    'Visit official website': 'زيارة الموقع الرسمي', 'Official pricing': 'الأسعار الرسمية', 'Compare with another model': 'قارن مع نموذج آخر',
    'Illustrative cover motif created for NEXORA AI. It is not an official screenshot or a sample of model output.': 'غلاف توضيحي أُنشئ لـ NEXORA AI. ليس لقطة شاشة رسمية ولا نموذجاً من مخرجات الأداة.',
    'Overview': 'نظرة عامة', 'Main features': 'أبرز المزايا', 'Pricing and access': 'الأسعار والوصول', 'Pricing information': 'معلومات الأسعار',
    'Pros and cons': 'الإيجابيات والسلوك', 'Strengths and limitations': 'المزايا والحدود', 'Strengths': 'المزايا', 'Limitations': 'الحدود',
    'Developer': 'المطوّر', 'At a glance': 'باختصار', 'Category': 'التصنيف', 'Provider': 'المزوّد', 'Pricing': 'التسعير', 'Free plan': 'الخطة المجانية',
    'Verified': 'تاريخ التحقق', 'Catalog added': 'أُضيف إلى الدليل', 'Supported platforms': 'المنصات المدعومة', 'Pricing model': 'نموذج التسعير',
    'Check official pricing': 'تحقّق من الأسعار الرسمية', 'How to read this page': 'كيف تقرأ هذه الصفحة', 'Our evaluation method': 'منهجية التقييم',
    'Related AI models': 'نماذج ذات صلة', 'Editorial review': 'مراجعة تحريرية',
    'Official site:': 'الموقع الرسمي:',
    'Features:': 'المزايا:', 'Last updated': 'آخر تحديث', 'Typical speed (editorial)': 'السرعة المعتادة (تقدير تحريري)',
    'Follows official pricing': 'يتبع التسعير الرسمي',
    /* Experiments & finder */
    'Interactive AI experiments': 'تجارب تفاعلية', 'Learn by seeing the work.': 'تعلّم بمشاهدة العمل.',
    'Recorded demonstrations that show the brief, the steps, the tools and the result. Every experiment states clearly what is real, what is recorded and what was made as an editorial sample.':
      'عروض مسجّلة تُظهر الموجز والخطوات والأدوات والنتيجة. كل تجربة توضح ما هو حقيقي وما هو مسجّل وما أُعدّ كعيّنة تحريرية.',
    'Honesty rule:': 'قاعدة الصدق:', 'Filter experiments by category': 'تصفية التجارب حسب التصنيف', 'All': 'الكل',
    'Have a brief in mind?': 'لديك مشروع في بالك؟', 'Turn an experiment into a project.': 'حوّل التجربة إلى مشروع.',
    'We adapt these workflows for real campaigns, products and teams.': 'نكيّف سير العمل هذا لحملات ومنتجات وفرق حقيقية.',
    'AI Tool Finder': 'مُرشد الأدوات', 'Answer three quick questions. We shortlist tools from the directory and link you to their official sites.':
      'أجب عن ثلاثة أسئلة سريعة. نرشّح لك أدوات من الدليل ونربطك بمواقعها الرسمية.',
    'This finder runs in your browser from the catalog above. It is not a live AI model and it does not rank tools by paid placement.':
      'يعمل هذا المرشد في متصفحك اعتماداً على دليل الموقع. ليس نموذج ذكاء اصطناعي مباشراً ولا يرتّب الأدوات مقابل مقابل مالي.',
    'What do you want to do?': 'ماذا تريد أن تفعل؟', 'Choose a task': 'اختر مهمة', 'Budget': 'الميزانية', 'Any pricing': 'أي تسعير',
    'Platform': 'المنصة', 'Any platform': 'أي منصة', 'Web': 'الويب', 'API': 'واجهة برمجية', 'Mobile': 'الهاتف', 'Desktop': 'سطح المكتب',
    'Find my tools': 'اقترح أدوات', 'Pick a task first.': 'اختر مهمة أولاً.', 'Try it': 'جرّبها', 'Shortlist': 'قائمة مختارة',
    'No exact match. Try a wider budget or platform.': 'لا تطابق دقيق. جرّب ميزانية أو منصة أوسع.',
    /* Experiment detail */
    'The brief': 'الموجز', 'What we set out to show': 'ما أردنا إظهاره', 'Prompt / brief used': 'الموجّه / الموجز المستخدم', 'Direction notes': 'ملاحظات الإخراج',
    'Demonstration media': 'وسائط العرض', 'What it looks like': 'كيف تبدو النتيجة', 'Step by step': 'خطوة بخطوة', 'How we did it': 'كيف نفّذناها',
    'Results': 'النتائج', 'What we got': 'ما حصلنا عليه', 'Takeaway': 'الخلاصة', 'Type': 'النوع', 'Recorded demo': 'عرض مسجّل', 'Level': 'المستوى', 'Time': 'المدة', 'Published': 'النشر',
    'Tools used in this workflow': 'الأدوات المستخدمة', 'Want this for your brand?': 'تريد هذا لمشروعك؟',
    'We can adapt this workflow to a real brief, with a written scope and a clear price before work starts.': 'نكيّف سير العمل هذا لموجز حقيقي، بنطاق مكتوب وسعر واضح قبل بدء العمل.',
    'Request a similar project': 'اطلب مشروعاً مشابهاً', 'More experiments': 'تجارب أخرى',
    'Play browser voice preview': 'شغّل معاينة الصوت من المتصفح', 'Stop preview': 'أوقف المعاينة', 'Browser speech engine · not an AI model': 'محرك نطق المتصفح · ليس نموذج ذكاء اصطناعي',
    'Speech preview not supported here': 'معاينة الصوت غير مدعومة هنا', 'Drag to compare the two images': 'اسحب لمقارنة الصورتين',
    'Direction A': 'الاتجاه أ', 'Direction B': 'الاتجاه ب', 'Before': 'قبل', 'After': 'بعد',
    'Drag the handle, or use the arrow keys when the slider is focused, to compare both images.': 'اسحب المقبض أو استخدم مفاتيح الأسهم عند التركيز على الشريط لمقارنة الصورتين.',
    'Storyboard frames only. No finished video is shown, and no video model runs on this page.': 'إطارات لوحة القصة فقط. لا يوجد فيديو نهائي ولا نموذج فيديو يعمل في هذه الصفحة.',
    /* Services */
    'AI services for teams that want to ship.': 'خدمات ذكاء اصطناعي للفرق التي تريد الإنجاز.',
    'Clear deliverables, published starting prices and a human edit on every output. Pick a service or send us the problem and we will suggest the smallest useful scope.':
      'مخرجات واضحة وأسعار ابتدائية معلنة وتحرير بشري لكل مخرج. اختر خدمة أو أرسل لنا المشكلة ونقترح أصغر نطاق مفيد.',
    'Request a service': 'اطلب خدمة', 'Transparent by design:': 'الشفافية أولاً:',
    'NEXORA AI is a new studio. We do not publish client logos or results we cannot verify. Every project starts with a written scope and a fixed price before work begins.':
      'NEXORA AI استوديو جديد. لا ننشر شعارات عملاء أو نتائج لا نستطيع التحقق منها. كل مشروع يبدأ بنطاق مكتوب وسعر ثابت قبل العمل.',
    'Six ways we can help': 'ست طرق نساعدك بها', 'Starting prices in USD · editable in Admin': 'الأسعار الابتدائية بالدولار · قابلة للتعديل في لوحة التحكم',
    'How we work': 'كيف نعمل', 'A small, predictable process.': 'عملية صغيرة وواضحة.',
    'No long discovery decks. Four steps, clear checkpoints and one person accountable for the result.': 'بلا عروض استكشافية طويلة. أربع خطوات ونقاط مراجعة واضحة وشخص واحد مسؤول عن النتيجة.',
    'Tell us what you need.': 'أخبرنا بما تحتاجه.', 'What happens next': 'ماذا يحدث بعد ذلك؟', 'Not sure which service fits?': 'لست متأكداً من الخدمة المناسبة؟',
    'Compare AI tools first': 'قارن الأدوات أولاً', 'Good requests include': 'الطلب الجيد يتضمن',
    'A clear outcome and audience': 'نتيجة واضحة وجمهوراً محدداً', 'Your deadline and any fixed dates': 'موعدك وأي تواريخ ثابتة', 'A realistic budget range': 'نطاق ميزانية واقعي',
    'Links to existing brand or product material': 'روابط لمواد العلامة أو المنتج الحالية',
    /* Forms */
    'Prototype notice:': 'ملاحظة النسخة التجريبية:', 'Full name': 'الاسم الكامل', 'Your full name': 'اسمك الكامل', 'Subject': 'الموضوع',
    'What is this request about?': 'ما موضوع الطلب؟', 'Service type': 'نوع الخدمة', 'Choose a service': 'اختر خدمة', 'Message': 'الرسالة',
    'Send request': 'أرسل الطلب', 'Saved in this browser': 'حُفظ في هذا المتصفح', 'Send another request': 'أرسل طلباً آخر', 'Back to services': 'العودة إلى الخدمات',
    'Please enter your full name (at least 2 characters).': 'يرجى إدخال اسمك الكامل (حرفان على الأقل).',
    'Enter a valid email address, for example name@company.com.': 'أدخل بريداً إلكترونياً صحيحاً، مثل name@company.com.',
    'Please add a short subject (at least 3 characters).': 'يرجى إضافة موضوع قصير (3 أحرف على الأقل).',
    'Please choose the service you need.': 'يرجى اختيار الخدمة التي تحتاجها.',
    'Please write at least 20 characters so we can understand the request.': 'يرجى كتابة 20 حرفاً على الأقل لنفهم طلبك.',
    'At least 20 characters. Do not include passwords, payment details or confidential data.': '20 حرفاً على الأقل. لا تذكر كلمات مرور أو بيانات دفع أو معلومات سرية.',
    /* Compare */
    'AI comparison': 'مقارنة الأدوات', 'Compare AI models side by side.': 'قارن نماذج الذكاء الاصطناعي جنباً إلى جنب.',
    'Choose two or three tools and compare purpose, features, pricing label, free-plan access, platforms, strengths and limitations. Verified facts and editorial opinion are marked separately.':
      'اختر أداتين أو ثلاثاً وقارن الغرض والمزايا وتصنيف السعر والخطة المجانية والمنصات والمزايا والحدود. الحقائق الموثّقة والرأي التحريري مفصولان بوضوح.',
    'Model A': 'النموذج أ', 'Model B': 'النموذج ب', 'Model C': 'النموذج ج', '(optional)': '(اختياري)', 'Choose a model': 'اختر نموذجاً', 'Add a third model': 'أضف نموذجاً ثالثاً',
    'Pick different tools in each field. The URL updates so you can share this comparison.': 'اختر أدوات مختلفة في كل حقل. يتحدّث الرابط لتتمكن من مشاركة المقارنة.',
    'How to read this comparison:': 'كيف تقرأ هذه المقارنة:',
    'Comparison': 'المقارنة', 'Main purpose': 'الغرض الرئيسي', 'Free plan': 'الخطة المجانية', 'Platforms': 'المنصات', 'Key features': 'أبرز المزايا',
    'Output speed (editorial guide)': 'سرعة الإخراج (دليل تحريري)', 'Strengths': 'المزايا', 'Limitations': 'الحدود', 'Official links': 'الروابط الرسمية',
    'Source and update date': 'المصدر وتاريخ التحديث', 'Website': 'الموقع', 'Review': 'المراجعة', 'Remove': 'إزالة',
    'Choose different models': 'اختر نماذج مختلفة', 'The same tool is selected twice. Pick another model in one of the fields to see a useful comparison.': 'تم اختيار الأداة نفسها مرتين. اختر نموذجاً آخر في أحد الحقول لمقارنة مفيدة.',
    'Select at least two models': 'اختر نموذجين على الأقل', 'Choose a tool in both the Model A and Model B fields to build the table.': 'اختر أداة في حقلي النموذج أ والنموذج ب لبناء الجدول.',
    'Swipe the table sideways to see every model. Or rotate your device.': 'اسحب الجدول جانبياً لرؤية كل النماذج، أو أدر جهازك.',
    /* Resources & article */
    'Resources and blog': 'المصادر والمدونة', 'Ideas you can put to work.': 'أفكار قابلة للتطبيق.',
    'AI news, practical tutorials, tool reviews, comparisons and beginner guides. Written and edited by people, with sources and dates attached.':
      'أخبار وتدريبات عملية ومراجعات ومقارنات وأدلة للمبتدئين. يكتبها ويحرّرها أشخاص، مع المصادر والتواريخ.',
    'Filter articles': 'تصفية المقالات', 'Search articles': 'ابحث في المقالات', 'Search articles, topics or tools…': 'ابحث في المقالات أو المواضيع أو الأدوات…',
    'Filter by article category': 'تصفية حسب تصنيف المقال', 'Featured': 'مميز', 'Showing': 'عرض', 'Newest first': 'الأحدث أولاً',
    'No articles match': 'لا توجد مقالات مطابقة', 'Try a different word or clear the filters to read everything in the library.': 'جرّب كلمة مختلفة أو امسح عوامل التصفية لقراءة كل المكتبة.',
    'You have reached the end of the library.': 'وصلت إلى نهاية المكتبة.',
    'Editorial note:': 'ملاحظة تحريرية:', 'All resources': 'كل المصادر', 'Copy link': 'انسخ الرابط', 'In this article': 'في هذا المقال',
    'Table of contents': 'جدول المحتويات', 'About this article': 'عن هذا المقال', 'Category:': 'التصنيف:', 'Published:': 'النشر:', 'Reading time:': 'مدة القراءة:', 'Author:': 'الكاتب:',
    'Explore the directory': 'استكشف الدليل', 'Related articles': 'مقالات ذات صلة', 'Article sidebar': 'الشريط الجانبي للمقال', 'Article': 'مقال',
    /* About */
    'A clearer way to find your way around AI.': 'طريقة أوضح للتنقل في عالم الذكاء الاصطناعي.',
    'What we stand for': 'ما نؤمن به', 'Six rules we hold ourselves to.': 'ست قواعد نلتزم بها.',
    'They shape what we publish, what we refuse to publish and how we describe the work.': 'تشكّل ما ننشره وما نرفض نشره وكيف نصف العمل.',
    'Read our reviews': 'اقرأ مراجعاتنا', 'How we label content': 'كيف نصنّف المحتوى', 'Verified facts look different from opinions.': 'الحقائق الموثّقة تختلف عن الآراء.',
    'Label': 'التصنيف', 'What it means': 'ما يعنيه', 'Where you see it': 'أين تراه',
    'Roadmap and limits': 'الخطة والحدود', 'What works today. What needs a backend.': 'ما يعمل اليوم. وما يحتاج إلى خادم.',
    'Working in this version': 'يعمل في هذه النسخة', 'Needs a backend': 'يحتاج إلى خادم', 'Planned direction': 'الاتجاه القادم',
    'Talk to us': 'تواصل معنا', 'Found a tool we should review?': 'وجدت أداة تستحق المراجعة؟',
    'Tell us what to test, or bring us a real project. We answer every legitimate request.': 'أخبرنا بما نختبره، أو اعرض مشروعاً حقيقياً. نجيب عن كل طلب جاد.',
    'Contact NEXORA AI': 'تواصل مع NEXORA AI', 'See services': 'شاهد الخدمات',
    /* Contact */
    'Start a conversation.': 'ابدأ الحديث.',
    'Request a service, ask about a tool or tell us what is missing from the directory. Use the form below and we will route it to the right place.':
      'اطلب خدمة أو اسأل عن أداة أو أخبرنا بما ينقص الدليل. استخدم النموذج أدناه وسنوجّه طلبك للمكان الصحيح.',
    'Email (placeholder)': 'البريد (عنوان مؤقت)', 'Response time': 'وقت الرد', 'Common questions': 'أسئلة شائعة',
    'Is this form live?': 'هل النموذج مفعّل؟', 'How do I request a specific service?': 'كيف أطلب خدمة محددة؟', 'Can I ask for a tool review?': 'هل أستطيع اقتراح أداة للمراجعة؟',
    'Do you offer custom prices?': 'هل تقدمون أسعاراً مخصصة؟',
    /* Saved */
    'Your library': 'مكتبتك', 'Saved models.': 'النماذج المحفوظة.',
    'Your favorites and recently viewed tools are stored in this browser only. Clear your browser data and they will reset.': 'المفضلة والأدوات التي شاهدتها حديثاً محفوظة في هذا المتصفح فقط. بمسح بيانات المتصفح ستُحذف.',
    'Explore all models': 'استكشف كل النماذج', 'Favorites': 'المفضلة', 'No saved models yet': 'لا توجد نماذج محفوظة بعد',
    'Use the heart button on any model card or detail page to keep a shortlist here for later.': 'استخدم زر القلب في أي بطاقة أو صفحة نموذج للاحتفاظ بقائمة هنا.',
    'Recently viewed': 'شوهدت حديثاً', 'Nothing viewed yet': 'لم تشاهد شيئاً بعد', 'Open a model detail page and it will appear here for a quick return.': 'افتح صفحة نموذج وسيظهر هنا للعودة السريعة.',
    /* 404 */
    'Page not found': 'الصفحة غير موجودة', 'Lost in the model space': 'ضائع في فضاء النماذج', 'This page is not in our catalog.': 'هذه الصفحة غير موجودة في الدليل.',
    'The address may be wrong, or the page may have moved. Try one of the routes below, or search the whole site.': 'قد يكون العنوان خطأً أو نُقلت الصفحة. جرّب أحد الروابط أدناه أو ابحث في الموقع.',
    'Back to home': 'العودة للرئيسية', 'Search the site': 'ابحث في الموقع',
    /* Privacy */
    'Privacy Policy': 'سياسة الخصوصية', 'Your data, in plain language.': 'بياناتك بلغة واضحة.',
    'Last updated:': 'آخر تحديث:', 'The short version': 'الخلاصة', 'What this site stores': 'ما يخزّنه هذا الموقع',
    'What we do not do': 'ما لا نفعله', 'Third-party links and services': 'روابط وخدمات الطرف الثالث', 'Your choices': 'خياراتك', 'Contact about privacy': 'التواصل بخصوص الخصوصية',
    'Privacy questions': 'أسئلة الخصوصية',
    /* Catalog, titles and longer page copy */
    'Saved models': 'النماذج المحفوظة', 'AI Image Creation': 'إنشاء الصور بالذكاء الاصطناعي', 'AI Video Advertising': 'إعلانات الفيديو بالذكاء الاصطناعي',
    'Website Development': 'تطوير المواقع', '· Prototype data stays in this browser': '· بيانات النسخة التجريبية تبقى في هذا المتصفح',
    'Explore all 42 models': 'استكشف كل 42 نموذجاً', 'Editor’s picks,': 'اختيارات المحرر،', 'matched to a job.': 'لكل مهمة.',
    'Best for video workflows': 'الأفضل لسير عمل الفيديو', 'Best all-round starting point': 'أفضل بداية شاملة', 'Best for voice production': 'الأفضل لإنتاج الصوت', 'Best for team knowledge': 'الأفضل لمعرفة الفريق',
    'Explore powerful AI models, experiment with emerging technologies, and discover tools that transform the way you create and work.': 'استكشف نماذج ذكاء اصطناعي قوية، وجرّب تقنيات ناشئة، واكتشف أدوات تغيّر طريقة إبداعك وعملك.',
    'AI tools listed': 'أداة مدرجة',
    'Prototype notice: this form stores your email in this browser only. No email is sent until a mailing service is connected.': 'ملاحظة النسخة التجريبية: يحفظ هذا النموذج بريدك في هذا المتصفح فقط. لا يُرسل أي بريد حتى تُربط خدمة بريدية.',
    'Explore AI Models — AI Tools Directory | NEXORA AI': 'استكشف نماذج الذكاء الاصطناعي — دليل الأدوات | NEXORA AI',
    'Compare AI Models Side by Side — NEXORA AI': 'قارن نماذج الذكاء الاصطناعي جنباً إلى جنب — NEXORA AI',
    'AI Experiments and Recorded Demonstrations — NEXORA AI': 'تجارب الذكاء الاصطناعي والعروض المسجّلة — NEXORA AI',
    'AI Services — NEXORA AI': 'خدمات الذكاء الاصطناعي — NEXORA AI',
    'Resources and blog — NEXORA AI': 'المصادر والمدونة — NEXORA AI',
    'About NEXORA AI — Our Mission and Review Method': 'عن NEXORA AI — مهمتنا ومنهجية المراجعة',
    'About NEXORA AI — Discover. Experiment. Create.': 'عن NEXORA AI — اكتشف. جرّب. ابتكر.',
    'Contact NEXORA AI — Request a Service or Ask a Question': 'تواصل مع NEXORA AI — اطلب خدمة أو اطرح سؤالاً',
    'Privacy Policy — NEXORA AI': 'سياسة الخصوصية — NEXORA AI',
    'NEXORA AI — Discover. Experiment. Create.': 'NEXORA AI — اكتشف. جرّب. ابتكر.',
    'Best for:': 'الأنسب لـ:', 'Checked against official pages': 'مفحوص على الصفحات الرسمية', 'Strengths: editorial': 'المزايا: تحريري', 'From official plans': 'من الخطط الرسمية',
    'NEXORA AI does not list numeric prices for third-party tools because plans and regional pricing change often. Always confirm the current price on the provider’s pricing page before you buy.': 'لا تدرج NEXORA AI أسعاراً رقمية لأدوات الطرف الثالث لأن الخطط والأسعار الإقليمية تتغير كثيراً. تأكّد دائماً من السعر الحالي في صفحة أسعار المزوّد قبل الشراء.',
    'Editorial opinion.': 'رأي تحريري.',
    'Strengths, “best for”, typical speed guide and review commentary.': 'المزايا، «الأنسب لـ»، دليل السرعة المعتادة، وتعليق المراجعة.',
    'Transparency:': 'الشفافية:',
    'This is an independent editorial page. NEXORA AI does not currently run affiliate links or sponsored placements in this directory. If that changes, sponsored items and affiliate links will be labelled clearly.': 'هذه صفحة تحريرية مستقلة. لا تستخدم NEXORA AI حالياً روابط تابعة أو مواضع مدفوعة في هذا الدليل. إن تغيّر ذلك فستُوسم العناصر المدعومة والروابط التابعة بوضوح.',
    'Recorded demonstration, not a live model.': 'عرض مسجّل، ليس نموذجاً مباشراً.',
    'Static gallery — not live generation.': 'معرض ثابت — ليس توليداً مباشراً.',
    'none of these experiments runs a live AI model. Each one is a recorded walkthrough, an interactive comparison or a static sample made for this prototype.': 'لا تشغّل أي من هذه التجارب نموذج ذكاء اصطناعي مباشراً. كل واحدة جولة مسجّلة أو مقارنة تفاعلية أو عيّنة ثابتة أُعدّت لهذه النسخة التجريبية.',
    'The finder runs in your browser from the catalog above. It is not a live AI model and it does not rank tools by paid placement.': 'يعمل المرشد في متصفحك اعتماداً على دليل الموقع. ليس نموذج ذكاء اصطناعي مباشراً ولا يرتّب الأدوات مقابل مقابل مالي.',
    'This finder runs in your browser from the catalog above. It is not a live AI model and it does not rank tools by paid placement.': 'يعمل هذا المرشد في متصفحك اعتماداً على دليل الموقع. ليس نموذج ذكاء اصطناعي مباشراً ولا يرتّب الأدوات مقابل مقابل مالي.',
    'Hands-on tool': 'أداة تطبيقية',
    'Brief': 'الموجز', 'Tell us the goal, audience, timing and budget range through the request form.': 'أخبرنا بالهدف والجمهور والتوقيت ونطاق الميزانية عبر نموذج الطلب.',
    'Written scope': 'نطاق مكتوب', 'We reply with a short scope, fixed price, deliverables and assumptions. Nothing starts until you approve it.': 'نجيب بنطاق قصير وسعر ثابت ومخرجات وافتراضات. لا يبدأ شيء حتى توافق.',
    'Production': 'الإنتاج', 'We share work in progress at agreed checkpoints, so feedback arrives before the final polish.': 'نشارك العمل الجاري عند نقاط مراجعة متفق عليها ليصل رأيك قبل الصقل النهائي.',
    'Handover': 'التسليم', 'You receive the source files, exports and a short guide to reuse what we built.': 'تستلم ملفات المصدر والنسخ النهائية ودليلاً قصيراً لإعادة استخدام ما بنيناه.',
    'Choose a service and describe the outcome you want. In this prototype the form saves locally so you can test the workflow in Admin.': 'اختر خدمة وصف النتيجة التي تريدها. في هذه النسخة التجريبية يحفظ النموذج محلياً لتختبر سير العمل في لوحة التحكم.',
    'this form is not connected to email yet. A valid request is saved in this browser only and appears in the Admin prototype. Please do not enter confidential information.': 'هذا النموذج غير مرتبط بالبريد بعد. يُحفظ الطلب الصالح في هذا المتصفح فقط ويظهر في لوحة التحكم التجريبية. لا تدخل معلومات سرية.',
    'No request is sent from this prototype. It is stored locally for review in Admin.': 'لا يُرسل أي طلب من هذه النسخة التجريبية. يُخزَّن محلياً للمراجعة في لوحة التحكم.',
    'In a live setup, your request goes to the NEXORA AI inbox and we reply within two business days with a scope and price. In this prototype it stays in your browser and appears in Admin.': 'في الإعداد الحي يذهب طلبك إلى بريد NEXORA AI ونجيب خلال يومَي عمل بنطاق وسعر. في هذه النسخة التجريبية يبقى في متصفحك ويظهر في لوحة التحكم.',
    'Choose the closest option and describe the real problem in your message. We will tell you if a smaller scope is better.': 'اختر الخيار الأقرب واشرح المشكلة الحقيقية في رسالتك. سنخبرك إن كان نطاق أصغر أفضل.',
    'What happens next': 'ماذا يحدث بعد ذلك؟',
    'We can adapt this workflow to a real brief, with a written scope and a clear price before work starts.': 'نكيّف سير العمل هذا لموجز حقيقي بنطاق مكتوب وسعر واضح قبل بدء العمل.',
    'AI services for teams that want to ship.': 'خدمات ذكاء اصطناعي للفرق التي تريد الإنجاز.',
    'Privacy': 'الخصوصية', 'Your data, in plain language. This policy explains what the NEXORA AI prototype stores, what it does not collect, and what will change when a backend is connected.': 'بياناتك بلغة واضحة. توضح هذه السياسة ما تخزّنه نسخة NEXORA AI التجريبية، وما لا تجمعه، وما سيتغير عند ربط خادم.',
    '16 December 2026': '16 ديسمبر 2026', 'Applies to: NEXORA AI public pages and the Admin prototype': 'ينطبق على: صفحات NEXORA AI العامة ولوحة التحكم التجريبية',
    'The short version:': 'الخلاصة:', 'this prototype has no user accounts, no analytics and no mailing service. It stores the choices you make in this browser only. No request or email is sent from this site until a real backend is connected and this policy is updated.': 'لا توجد في هذه النسخة حسابات مستخدمين ولا تحليلات ولا خدمة بريد. تخزّن اختياراتك في هذا المتصفح فقط. لا يُرسل أي طلب أو بريد من الموقع حتى يُربط خادم حقيقي وتُحدَّث هذه السياسة.',
    'Data kept in your browser': 'بيانات محفوظة في متصفحك', 'The NEXORA AI prototype uses your browser’s local storage to remember preferences and form entries. This data stays on your device. It is not sent to NEXORA AI and it is not shared with anyone.': 'تستخدم نسخة NEXORA AI التجريبية التخزين المحلي في متصفحك لتذكّر التفضيلات ومدخلات النماذج. تبقى هذه البيانات على جهازك ولا تُرسل إلى NEXORA AI ولا تُشارك مع أحد.',
    '— edits made in the Admin prototype to models, services, experiments, articles and settings.': '— التعديلات في لوحة التحكم التجريبية على النماذج والخدمات والتجارب والمقالات والإعدادات.',
    '— the models you save with the heart button.': '— النماذج التي تحفظها بزر القلب.',
    '— the last models you opened, so the Saved page can show them again.': '— آخر النماذج التي فتحتها لتظهر مجدداً في صفحة المحفوظات.',
    '— your choice of light or dark appearance.': '— اختيارك للمظهر الفاتح أو الداكن.',
    '— your choice of English or Arabic interface.': '— اختيارك لواجهة الإنجليزية أو العربية.',
    '— the email address you type in the newsletter form. No email is sent.': '— البريد الإلكتروني الذي تكتبه في نموذج النشرة. لا يُرسل أي بريد.',
    'Contact and service requests': 'طلبات التواصل والخدمات', '— the name, email, subject, service type and message you submit. The request is stored locally and shown in the Admin prototype. No email is sent.': '— الاسم والبريد والموضوع ونوع الخدمة والرسالة التي ترسلها. يُحفظ الطلب محلياً ويظهر في لوحة التحكم التجريبية. لا يُرسل أي بريد.',
    'Please do not enter passwords, payment details, identity documents or confidential information into any prototype form.': 'يرجى عدم إدخال كلمات مرور أو بيانات دفع أو وثائق هوية أو معلومات سرية في أي نموذج تجريبي.',
    'No tracking, no accounts, no sale of data': 'لا تتبّع ولا حسابات ولا بيع للبيانات',
    'We do not use analytics, advertising pixels or behavioural tracking on this prototype.': 'لا نستخدم التحليلات أو بكسلات الإعلانات أو التتبّع السلوكي في هذه النسخة التجريبية.',
    'We do not create user accounts or collect sign-in credentials.': 'لا ننشئ حسابات مستخدمين ولا نجمع بيانات تسجيل الدخول.',
    'We do not sell, rent or trade personal data.': 'لا نبيع البيانات الشخصية ولا نؤجرها ولا نتاجر بها.',
    'We do not send marketing email. The newsletter form is a local-only demonstration.': 'لا نرسل بريداً تسويقياً. نموذج النشرة عرض محلي فقط.',
    'We do not use cookies for advertising or cross-site tracking.': 'لا نستخدم ملفات تعريف الارتباط للإعلانات أو التتبّع عبر المواقع.',
    'When you leave this site': 'عندما تغادر هذا الموقع',
    'Model cards and review pages link to official provider websites and pricing pages. Those sites have their own privacy policies and terms. Read them before you create an account or share personal data.': 'تربط بطاقات النماذج وصفحات المراجعة بمواقع المزوّدين الرسمية وصفحات الأسعار. لتلك المواقع سياسات خصوصية وشروط خاصة بها. اقرأها قبل إنشاء حساب أو مشاركة بيانات شخصية.',
    'This prototype loads web fonts from Google Fonts. Google may receive standard technical information such as your IP address and browser details when the font files are requested. If you open the Admin prototype, all data still stays in this browser.': 'تحمّل هذه النسخة خطوط ويب من Google Fonts. قد تتلقى Google معلومات تقنية قياسية مثل عنوان IP وتفاصيل المتصفح عند طلب ملفات الخطوط. وإذا فتحت لوحة التحكم التجريبية فتبقى كل البيانات في هذا المتصفح.',
    'How to remove local data': 'كيف تحذف البيانات المحلية',
    'You can clear this prototype’s data at any time. In most browsers, open your browser settings, find the options for site data or cookies for this site, and delete them. You can also use the reset option in the Admin prototype to restore the original sample content.': 'يمكنك مسح بيانات هذه النسخة في أي وقت. في معظم المتصفحات افتح إعدادات المتصفح وابحث عن خيارات بيانات الموقع أو ملفات تعريف الارتباط لهذا الموقع واحذفها. ويمكنك أيضاً استخدام خيار إعادة الضبط في لوحة التحكم لاستعادة المحتوى التجريبي الأصلي.',
    'Clearing browser data removes your saved models, theme, language choice, newsletter entry, locally saved requests and Admin edits. It does not affect any external provider website.': 'مسح بيانات المتصفح يزيل النماذج المحفوظة والمظهر واختيار اللغة ومدخل النشرة والطلبات المحلية وتعديلات لوحة التحكم. ولا يؤثر على أي موقع خارجي لمزوّد.',
    'When a backend is connected': 'عند ربط خادم', 'What will change after launch': 'ما سيتغير بعد الإطلاق',
    'A production launch needs a real backend for shared content, secure admin sign-in, email delivery and spam protection. When that happens, this policy must be updated before any personal data is collected. The update will name the provider, the purpose, the retention period and how to request deletion.': 'يحتاج الإطلاق الفعلي إلى خادم حقيقي للمحتوى المشترك وتسجيل دخول آمن للإدارة وإرسال البريد والحماية من الرسائل المزعجة. وعندها يجب تحديث هذه السياسة قبل جمع أي بيانات شخصية. سيسمّي التحديث المزوّد والغرض ومدة الاحتفاظ وطريقة طلب الحذف.',
    'Prototype status:': 'حالة النسخة التجريبية:', 'no server-side storage exists in this version. Until a backend is connected, NEXORA AI cannot access, export or delete data stored in your browser.': 'لا يوجد تخزين على الخادم في هذه النسخة. وحتى يُربط خادم لا تستطيع NEXORA AI الوصول إلى البيانات المحفوظة في متصفحك أو تصديرها أو حذفها.',
    'Questions about this policy': 'أسئلة حول هذه السياسة', 'Email': 'البريد الإلكتروني',
    '— this is a placeholder address in the prototype and is not monitored. Replace it with a monitored inbox before launch. You can also use the': '— هذا عنوان مؤقت في النسخة التجريبية وغير مُراقَب. استبدله بصندوق بريد مُراقَب قبل الإطلاق. يمكنك أيضاً استخدام',
    'contact page': 'صفحة التواصل', '; the form saves locally in your browser only.': '؛ يحفظ النموذج محلياً في متصفحك فقط.',
    'Storage': 'التخزين', 'This browser only': 'هذا المتصفح فقط', 'Analytics': 'التحليلات', 'None': 'لا يوجد', 'Accounts': 'الحسابات', 'Emails sent': 'رسائل مُرسلة', 'Policy date': 'تاريخ السياسة', 'Related pages': 'صفحات ذات صلة', 'Privacy summary': 'ملخص الخصوصية',
    /* Errors */
    'This page could not load': 'تعذّر تحميل هذه الصفحة', 'Reload': 'أعد التحميل',
    'Close': 'إغلاق', 'Loading': 'جارٍ التحميل'
  };

  /* Pattern rules for text with numbers, names or user content inside it. */
  const RULES = [
    [/^Showing (\d+) of (\d+) (models?|articles?|recorded experiments?)(.*)$/i, function (m) {
      const noun = /article/i.test(m[3]) ? 'مقال' : (/experiment/i.test(m[3]) ? 'تجربة مسجّلة' : 'نموذج');
      return 'عرض ' + m[1] + ' من ' + m[2] + ' ' + noun + m[4];
    }],
    [/^Load (\d+) more (models?|articles?)(.*)$/i, function (m, rest) { return 'حمّل ' + m[1] + ' ' + (/article/i.test(m[2]) ? 'مقالات' : 'نماذج') + ' إضافية'; }],
    [/^(\d+) more available$/i, '$1 أخرى متاحة'],
    [/^(\d+) tools? used$/i, function (m) { return 'استُخدمت ' + m[1] + ' أدوات'; }],
    [/^(\d+) tools? explored$/i, function (m) { return 'استُكشفت ' + m[1] + ' أدوات'; }],
    [/^(\d+) (\d+) more articles$/i, '$2 مقالاً إضافياً'],
    [/^Read (.*)$/i, 'اقرأ $1'],
    [/^View all (\d+) (models|articles)/i, function (m) { return 'شاهد كل ' + m[1] + ' ' + (/article/i.test(m[2]) ? 'مقالات' : 'نموذج'); }],
    [/^From \$([\d,]+)$/, 'ابتداءً من $1$'],
    [/^From \$([\d,]+) · (.*)$/, 'ابتداءً من $1$ · $2'],
    [/^Remove from favorites$/i, 'أزل من المفضلة'],
    [/^Saved to your favorites$/i, 'أُضيف إلى المفضلة'],
    [/^Removed from favorites$/i, 'أُزيل من المفضلة'],
    [/^Best for: (.*)$/i, 'الأنسب لـ: $1'],
    [/^Category: (.*)$/i, 'التصنيف: $1'],
    [/^Provider: (.*)$/i, 'المزوّد: $1'],
    [/^Type: (.*)$/i, 'النوع: $1'],
    [/^Level: (.*)$/i, 'المستوى: $1'],
    [/^Time: (.*)$/i, 'المدة: $1'],
    [/^Published: (.*)$/i, 'النشر: $1'],
    [/^Author: (.*)$/i, 'الكاتب: $1'],
    [/^Pricing: (.*)$/i, 'التسعير: $1'],
    [/^Free plan: (.*)$/i, 'الخطة المجانية: $1'],
    [/^Verified: (.*)$/i, 'تاريخ التحقق: $1'],
    [/^Reference: (.*)$/i, 'المرجع: $1'],
    [/^Shot (\d+)$/i, 'اللقطة $1'],
    [/^Cover illustration for (.*)$/i, 'رسم غلاف لـ $1'],
    [/^(.+) cover illustration$/i, 'رسم غلاف لـ $1'],
    [/^(.+) demonstration cover$/i, 'غلاف عرض $1'],
    [/^(.+) · (Web|Discord)$/i, '$1 · الويب'],
    [/^(.+) (tool|tools)$/i, function (m) { return m[1] + ' أداة'; }],
    [/^© (\d{4}) NEXORA AI\. Product names and links belong to their owners\. Confirm pricing with each provider\.$/i, '© $1 NEXORA AI. أسماء المنتجات وروابطها ملك لأصحابها. تحقّق من الأسعار مع كل مزوّد.'],
    [/^(\d+) tools across (\d+) categories$/i, '$1 أداة في $2 تصنيفات'],
    [/^(\d+) tool(s)?$/i, '$1 أداة']
  ];

  function extraDict() { return (window && window.NEXORA_I18N_EXTRA) || {}; }
  function extraRules() {
    const raw = (window && window.NEXORA_I18N_RULES_EXTRA) || [];
    const out = [];
    const walk = (items) => {
      (items || []).forEach((item) => {
        if (Array.isArray(item) && item.length === 2 && item[0] instanceof RegExp) out.push(item);
        else if (Array.isArray(item)) walk(item);
      });
    };
    walk(raw);
    return out;
  }
  function t(text) {
    if (text == null) return '';
    const raw = String(text);
    if (!/\S/.test(raw)) return raw;
    const key = raw.trim();
    const XD = extraDict();
    if (XD[key] !== undefined) return raw.replace(key, XD[key]);
    if (DICT[key] !== undefined) return raw.replace(key, DICT[key]);
    const XR = extraRules();
    for (let i = 0; i < XR.length; i += 1) {
      const next = key.replace(XR[i][0], XR[i][1]);
      if (next !== key) return raw.replace(key, next);
    }
    for (let i = 0; i < RULES.length; i += 1) {
      const next = key.replace(RULES[i][0], RULES[i][1]);
      if (next !== key) return raw.replace(key, next);
    }
    return raw;
  }

  /* --------------------------- content overlay --------------------------- */
  function localizeContent(content) {
    if (!isAr() || !window.NEXORA_AR_DATA) return content;
    const AR = window.NEXORA_AR_DATA;
    const out = JSON.parse(JSON.stringify(content));
    if (AR.settings && out.settings) out.settings = Object.assign(out.settings, AR.settings);
    if (AR.providers) {
      Object.keys(AR.providers).forEach((key) => { if (out.providers && out.providers[key] !== undefined) out.providers[key] = AR.providers[key]; });
    }
    const mergeList = (list, map, keyName) => {
      (list || []).forEach((item) => {
        const key = item[keyName || 'id'];
        const tr = map && (map[key] || (item.slug && map[item.slug]));
        if (!tr) return;
        if (item.category && tr.category) { item._sourceCategory = item.category; }
        if (item.pick && tr.pick) { item._sourcePick = item.pick; }
        Object.keys(tr).forEach((field) => {
          if (field === 'serviceId') { item.serviceId = tr[field]; return; }
          if (tr[field] !== undefined) item[field] = tr[field];
        });
      });
    };
    mergeList(out.categories, AR.categories, 'id');
    mergeList(out.models, AR.models, 'id');
    mergeList(out.services, AR.services, 'id');
    mergeList(out.experiments, AR.experiments, 'id');
    mergeList(out.articles, AR.articles, 'slug');
    return out;
  }

  /* ------------------------------ DOM layer ------------------------------ */
  const SKIP_TAGS = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, CODE: 1, PRE: 1, TEXTAREA: 1 };
  const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
  let applying = false;
  let observer = null;

  function shouldSkip(el) {
    if (!el) return true;
    return !!(el.closest && el.closest('[data-no-i18n]'));
  }

  function translateAttrs(el) {
    if (el.nodeType !== 1 || shouldSkip(el) || SKIP_TAGS[el.tagName]) return;
    ATTRS.forEach((attr) => {
      if (!el.hasAttribute(attr)) return;
      const value = el.getAttribute(attr);
      if (!value || !/[A-Za-z]/.test(value)) return;
      const next = t(value);
      if (next !== value) el.setAttribute(attr, next);
    });
  }

  function translateTextNode(node) {
    const parent = node.parentNode;
    if (!parent || SKIP_TAGS[parent.tagName] || shouldSkip(parent)) return;
    const value = node.nodeValue;
    if (!value || !/[A-Za-z]/.test(value)) return;
    const next = t(value);
    if (next !== value) node.nodeValue = next;
  }

  function apply(rootNode) {
    if (!isAr()) return;
    const root = rootNode || document.body;
    if (!root) return;
    applying = true;
    try {
      if (root.nodeType === 1) translateAttrs(root);
      if (root.querySelectorAll) root.querySelectorAll('*').forEach(translateAttrs);
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      const nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      nodes.forEach(translateTextNode);
    } finally { applying = false; }
    applyHead();
  }

  function applyHead() {
    if (!isAr()) return;
    if (document.title && /[A-Za-z]/.test(document.title)) document.title = t(document.title);
    ['meta[name="description"]', 'meta[property="og:title"]', 'meta[property="og:description"]', 'meta[name="twitter:title"]', 'meta[name="twitter:description"]'].forEach((sel) => {
      const el = document.querySelector(sel);
      if (!el) return;
      const value = el.getAttribute('content') || '';
      if (/[A-Za-z]/.test(value)) el.setAttribute('content', t(value));
    });
  }

  function startObserver() {
    if (!isAr() || observer || !document.body) return;
    observer = new MutationObserver(() => {
      if (applying) return;
      observer.disconnect();
      apply(document.body);
      observer.observe(document.body, { childList: true, subtree: true, characterData: true });
    });
    observer.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function setDocumentLanguage() {
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', isAr() ? 'rtl' : 'ltr');
  }

  function switchLang() {
    const next = isAr() ? 'en' : 'ar';
    saveLang(next);
    try {
      const url = new URL(window.location.href);
      if (next === 'ar') url.searchParams.set('lang', 'ar');
      else url.searchParams.delete('lang');
      window.location.href = url.toString();
    } catch (error) { window.location.reload(); }
  }

  setDocumentLanguage();

  window.NXI18n = {
    get lang() { return lang; },
    get isAr() { return isAr(); },
    dir: isAr() ? 'rtl' : 'ltr',
    t: (text) => (isAr() ? t(text) : String(text == null ? '' : text)),
    tr: t,
    apply: apply,
    localizeContent: localizeContent,
    switchLang,
    storageKey: STORE_KEY
  };

  document.addEventListener('click', (event) => {
    const btn = event.target.closest && event.target.closest('[data-lang-switch]');
    if (!btn) return;
    event.preventDefault();
    switchLang();
  });

  function boot() {
    setDocumentLanguage();
    if (isAr()) {
      apply(document.body);
      startObserver();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
