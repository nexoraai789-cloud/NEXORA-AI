/*
  NEXORA AI — editorial and service content (seed)
  ---------------------------------------------------------------------------
  Articles use a small text format that article.js and the admin preview parse:
    ## Heading          → section heading
    ### Heading         → sub-heading
    - item              → list item (consecutive lines form one list)
    > quote             → pull quote
    blank line          → new paragraph / block
  All other text is a normal paragraph.
*/
(function () {
  'use strict';

  const services = [
    {
      id: 'ai-image-creation', name: 'AI Image Creation', icon: 'image',
      short: 'Campaign visuals, product scenes and social assets built with a repeatable visual system.',
      description: 'We turn a written brief into a coherent set of images for a launch, campaign or storefront. You get finished assets, the art direction behind them and a prompt system your team can reuse.',
      deliverables: ['Creative brief and visual direction', 'A set of 8–12 finished images in agreed sizes', 'Prompt and style reference sheet', 'One revision round'],
      startingPrice: 290, timeline: '5–7 business days', featured: true
    },
    {
      id: 'ai-video-advertising', name: 'AI Video Advertising', icon: 'video',
      short: 'Short-form ad concepts and produced videos for social, web and paid media.',
      description: 'We develop a script, storyboard and AI-assisted video production for short ads and product spots. Every AI-generated shot is reviewed for artefacts, brand fit and platform specs before delivery.',
      deliverables: ['Concept, script and storyboard', 'One 15–30 second master video', 'Cutdowns for agreed aspect ratios', 'Caption files and thumbnail frames'],
      startingPrice: 1200, timeline: '10–14 business days', featured: true
    },
    {
      id: 'ai-branding-design', name: 'AI Branding and Design', icon: 'cube',
      short: 'Visual identity explorations and design systems accelerated with AI tools.',
      description: 'We use AI for fast exploration, then finish the work with human design judgement. Useful for new brands, product launches and teams that need a fresh direction before a full rebrand.',
      deliverables: ['Moodboard and two visual directions', 'Logo or wordmark refinement', 'Colour, type and image direction', 'A compact brand usage sheet'],
      startingPrice: 950, timeline: '10–15 business days', featured: true
    },
    {
      id: 'ai-website-development', name: 'AI Website Development', icon: 'code',
      short: 'Fast, responsive marketing sites with clear content and a practical build.',
      description: 'We plan, write and build a focused marketing site. AI helps with drafts and asset production; the structure, accessibility and performance are checked by hand before launch.',
      deliverables: ['Sitemap and page wireframes', 'Up to five responsive pages', 'Copy editing and image direction', 'Deployment and handover notes'],
      startingPrice: 1800, timeline: '2–4 weeks', featured: true
    },
    {
      id: 'ai-content-creation', name: 'AI Content Creation', icon: 'pen',
      short: 'Editorial articles, product descriptions and social copy with a human edit.',
      description: 'We build content that sounds like you, not like a generic model. Each piece starts from a clear brief and ends with a human edit, fact-check and SEO review.',
      deliverables: ['Content brief and keyword notes', 'A set of 4–6 edited articles or 12 social posts', 'Meta titles and descriptions', 'One revision round'],
      startingPrice: 390, timeline: '5–8 business days', featured: true
    },
    {
      id: 'ai-automation-consulting', name: 'AI Automation Consulting', icon: 'bolt',
      short: 'A practical map of the repetitive work AI can remove from your team.',
      description: 'We review your current workflows, identify realistic automation opportunities and produce a prioritised plan. Where useful, we prototype one workflow with tools you already pay for.',
      deliverables: ['Two-hour discovery workshop', 'Workflow and opportunity map', 'Prioritised 90-day roadmap', 'One low-risk automation prototype'],
      startingPrice: 650, timeline: '1–2 weeks', featured: true
    }
  ];

  const experiments = [
    {
      id: 'product-campaign', title: 'One brief, one product campaign', category: 'Image generation', mode: 'image',
      excerpt: 'How a single creative brief becomes a set of usable product visuals without losing consistency.',
      description: 'This recorded demonstration shows a simple studio workflow for a fictional skincare product. We start with one written brief, set a fixed palette and light direction, then produce variations for web and social. It is a walkthrough of method, not a live model.',
      tools: ['flux', 'adobe-firefly', 'canva-magic-studio'], cover: '/assets/images/exp-campaign.jpg',
      gallery: [{ src: '/assets/images/exp-campaign.jpg', alt: 'Editorial product-style still life of a cream ceramic bottle with a lime-green cap on a stone plinth', caption: 'Hero direction: warm ivory, soft daylight, one lime accent.' }],
      prompt: 'A sculptural matte ceramic bottle with a soft lime cap on a travertine plinth. Warm directional daylight from the left, ivory studio backdrop, soft long shadow, editorial product photography, generous negative space.',
      steps: [
        { title: 'Write the brief', text: 'We name the audience, the feeling, the product truth and three visual rules: ivory base, navy shadow, one lime accent.' },
        { title: 'Fix the variables', text: 'Aspect ratio, light direction and product placement stay locked. Only the backdrop and camera angle change between generations.' },
        { title: 'Generate a small batch', text: 'We compare outputs at low cost first, then upscale only the frames that match the brief.' },
        { title: 'Check the details', text: 'We inspect labels, edges and reflections. Anything that needs retouching goes to a human designer, not back into the prompt.' },
        { title: 'Finish for each channel', text: 'We crop for the target channels, add real copy in a design tool and export compressed files.' }
      ],
      results: ['A repeatable visual formula the team can brief again', 'A shortlist of on-brand frames from a small test batch', 'A clear split between what AI can finish and what needs a designer'],
      takeaway: 'Consistency comes from locked variables, not from writing longer prompts.',
      duration: 'About 2 hours', level: 'Beginner', date: '2026-12-05', featured: true,
      disclosure: 'Static gallery. These images were made as original editorial samples for this prototype. They are not live model output or official screenshots from the tools listed.'
    },
    {
      id: 'two-art-directions', title: 'One scene, two art directions', category: 'Text-to-image comparison', mode: 'compare',
      excerpt: 'A side-by-side look at how the same architectural scene changes when the visual language changes.',
      description: 'A comparison of two directions for the same brief: calm architectural photography and a bold risograph-style illustration. Drag the handle to compare the frames. Use this to decide which direction fits a campaign before you produce a full set.',
      tools: ['midjourney', 'adobe-firefly', 'ideogram'], cover: '/assets/images/exp-compare-a.jpg',
      gallery: [
        { src: '/assets/images/exp-compare-a.jpg', alt: 'Minimalist desert courtyard house in warm ivory concrete with a reflecting pool', caption: 'Direction A — calm, photographic, warm natural light.' },
        { src: '/assets/images/exp-compare-b.jpg', alt: 'Graphic risograph-style illustration of a desert courtyard house in navy, ivory and lime', caption: 'Direction B — graphic, high-contrast, poster-like.' }
      ],
      prompt: 'A minimalist desert courtyard house at dawn. Ivory concrete volumes, a still reflecting pool, one sculptural lime-green cactus, long soft shadows.',
      steps: [
        { title: 'Keep the scene identical', text: 'The subject, time of day and colour palette stay fixed so the comparison is fair.' },
        { title: 'Change only the medium', text: 'Direction A uses photographic language. Direction B asks for flat risograph shapes, grain and poster contrast.' },
        { title: 'Judge at thumbnail size', text: 'A good direction still reads clearly in a small social preview. If it only works large, it is probably too busy.' },
        { title: 'Pick the format before the tool', text: 'Photography suits travel and hospitality. A graphic treatment suits festivals, editorial features and bold brand campaigns.' }
      ],
      results: ['A clearer brief for stakeholders: “photographic” and “graphic” are now visible choices', 'A faster decision on art direction before spending on a full image set', 'A reusable scene prompt that can be re-rendered in other styles'],
      takeaway: 'Ask for a medium, not just a mood. “Risograph poster” gives a model more useful direction than “make it interesting”.',
      duration: 'About 45 minutes', level: 'Beginner', date: '2026-11-28', featured: true,
      disclosure: 'Recorded sample pair made for this prototype. The frames are not outputs from the tools listed and do not benchmark model quality.'
    },
    {
      id: 'sneaker-storyboard', title: 'Storyboarding a 30-second sneaker spot', category: 'AI video', mode: 'storyboard',
      excerpt: 'From a one-line idea to three editable frames that a video team can actually shoot or animate.',
      description: 'This recorded AI video demonstration shows the planning stage, not a finished video. We used a video model to explore framing and lighting, then turned the best frames into a three-shot storyboard for a fictional running shoe. No video file is presented as model output.',
      tools: ['runway', 'google-veo', 'kling-ai'], cover: '/assets/images/exp-video-1.jpg',
      gallery: [
        { src: '/assets/images/exp-video-1.jpg', alt: 'Cinematic frame of a lime-green and ivory running shoe floating in a dark urban underpass', caption: 'Shot 01 — hero product, wide, 0–8 seconds.' },
        { src: '/assets/images/exp-video-2.jpg', alt: 'Close-up of a lime-green shoe sole touching a puddle with droplets in the air', caption: 'Shot 02 — macro detail, 8–16 seconds.' },
        { src: '/assets/images/exp-video-3.jpg', alt: 'Runner seen from behind moving through a city plaza at dawn with navy shadows and lime light', caption: 'Shot 03 — human payoff, wide, 16–30 seconds.' }
      ],
      prompt: 'Three-shot storyboard for a running shoe. Navy and lime grade, hard rim light, wet concrete, dawn city. Shot 1: floating hero product. Shot 2: macro sole meets puddle. Shot 3: runner crosses the plaza from behind.',
      steps: [
        { title: 'Write the three beats', text: 'Product, detail, person. Each shot carries one idea and one camera move.' },
        { title: 'Generate still frames first', text: 'Exploring the look as images is cheaper and faster than generating video for every idea.' },
        { title: 'Lock lighting and grade', text: 'Keep the same rim light and palette across all three frames so the edit feels like one film.' },
        { title: 'Test motion separately', text: 'Only after the board is approved do we animate each shot. Motion tests stay short and are reviewed against the frame.' },
        { title: 'Decide what is AI and what is real', text: 'For a paid ad, compare the cost of animating, shooting or using motion graphics for each shot.' }
      ],
      results: ['Three clear frames that explain the spot in under a minute', 'A shared reference for client, editor and motion designer', 'A cost decision made before expensive video generation begins'],
      takeaway: 'Video models are most useful in pre-production when you treat them as a storyboard artist.',
      duration: 'About 3 hours', level: 'Intermediate', date: '2026-11-21', featured: true,
      disclosure: 'Storyboard demonstration only. Still frames are original editorial samples; no video playback is claimed and no live model runs on this page.'
    },
    {
      id: 'voice-narration', title: 'From script to narration: a voice workflow', category: 'Voice generation', mode: 'voice',
      excerpt: 'A practical narration pipeline for explainer videos, with checks for pronunciation, pace and rights.',
      description: 'A recorded look at how we prepare a 30-second explainer voiceover. You can read the script and preview it with your device’s built-in speech engine. That preview is a reading aid, not an AI voice model. The final voice would be produced in ElevenLabs or Murf AI with a paid commercial licence.',
      tools: ['elevenlabs', 'murf-ai'], cover: '/assets/images/cover-voice.jpg',
      gallery: [{ src: '/assets/images/cover-voice.jpg', alt: 'Abstract lime and ivory sound-wave ribbons on a midnight navy background', caption: 'Editorial cover art for the voice workflow.' }],
      prompt: 'Read at a calm, confident pace. Pause briefly after each sentence. Stress “clear” and “yours”. Target length: 28–32 seconds.',
      script: 'Every good AI workflow starts with a clear brief. Decide what the viewer should understand, then write for the ear, not the page. Short sentences help. One idea per line helps more. Record a draft, listen at normal speed, and mark every word that sounds wrong. Only then choose a voice and generate the final take.',
      steps: [
        { title: 'Write for the ear', text: 'Read the draft aloud. Cut clauses that make you run out of breath.' },
        { title: 'Mark the direction', text: 'Add pace, emphasis and pause notes before choosing a voice.' },
        { title: 'Test two voices', text: 'Generate one short paragraph with two voices. Judge clarity and brand fit, not just similarity to a human.' },
        { title: 'Check names and numbers', text: 'Listen for odd pronunciation in product names, prices and dates. Adjust spelling or phonetics and regenerate.' },
        { title: 'Confirm rights and export', text: 'Use a paid plan that grants commercial use. Export a WAV master and a compressed version for the web.' }
      ],
      results: ['A 30-second script with clear direction notes', 'A repeatable pronunciation check before full generation', 'A rights-aware handover file with master audio and licence notes'],
      takeaway: 'The script does more for voice quality than any voice setting.',
      duration: 'About 1 hour', level: 'Beginner', date: '2026-11-07', featured: false,
      disclosure: 'Script and workflow only. No AI audio samples are bundled. The browser preview button uses window.speechSynthesis on your device and is not an ElevenLabs or Murf AI output.'
    },
    {
      id: 'checkout-bug-review', title: 'A coding agent reviews a checkout bug', category: 'AI coding', mode: 'code',
      excerpt: 'A recorded example of asking a coding assistant to find and fix a rounding error, then checking its work.',
      description: 'This recorded example shows a small, well-scoped coding task: a checkout total adds a 10% discount with floating-point maths and produces a wrong cent value. We show the before and after code and the checks that matter more than the generated patch.',
      tools: ['github-copilot', 'cursor', 'claude-code'], cover: '/assets/images/cover-workspace.jpg',
      gallery: [{ src: '/assets/images/cover-workspace.jpg', alt: 'A calm ivory workspace with a laptop, notebook and lime sticky notes', caption: 'Editorial cover: the review happens in the editor and in tests.' }],
      prompt: 'This checkout total uses floating-point maths for money and can return an extra cent. Explain the cause, propose the smallest safe fix, and list the tests you would add.',
      language: 'javascript',
      codeBefore: `function applyDiscount(cents, percent) {\n  const discount = cents * (percent / 100);\n  return cents - discount;\n}\n\n// applyDiscount(1999, 10) → 1799.1\n// Expected: 1799 (round half up)`,
      codeAfter: `function applyDiscount(cents, percent) {\n  if (!Number.isInteger(cents) || cents < 0) {\n    throw new RangeError('cents must be a non-negative integer');\n  }\n  if (percent < 0 || percent > 100) {\n    throw new RangeError('percent must be between 0 and 100');\n  }\n  const discount = Math.round((cents * percent) / 100);\n  return cents - discount;\n}\n\n// applyDiscount(1999, 10) → 1799\n// Money stays in integer cents from start to finish.`,
      steps: [
        { title: 'Scope the task', text: 'One function, one bug, a clear expected result. Small tasks produce patches that are easy to review.' },
        { title: 'Ask for the cause first', text: 'A short explanation of why the bug happens is easier to verify than a large rewrite.' },
        { title: 'Read the patch line by line', text: 'The agent adds input checks and keeps money in integer cents. It does not change the function signature.' },
        { title: 'Run edge-case tests', text: 'Check zero, 100%, negative values above 100%, and totals where rounding matters.' },
        { title: 'Keep the review human', text: 'The code passes the checks, so it moves to a normal pull request. The agent does not merge its own work.' }
      ],
      results: ['A small patch that fixes the rounding path and rejects invalid input', 'A test list that covers the boundary values', 'A clear reminder to keep money in integer cents'],
      takeaway: 'Give a coding agent one narrow problem and a definition of done. Review the diff with the same care as a junior colleague’s pull request.',
      duration: 'About 20 minutes', level: 'Beginner', date: '2026-10-31', featured: false,
      disclosure: 'Recorded example created for this prototype. It is a static before/after code sample, not a live coding agent and not a benchmark of the tools listed.'
    },
    {
      id: 'listing-refresh', title: 'Refreshing a dull product photo', category: 'Before and after', mode: 'beforeafter',
      excerpt: 'A restrained retouch workflow that improves light and mood without changing the product itself.',
      description: 'A before-and-after creative project using an everyday vase photo. The goal is not to invent a new product. It is to improve light, depth and colour while keeping the object and its proportions honest. Drag the slider to inspect the change.',
      tools: ['adobe-firefly', 'flux', 'leonardo-ai'], cover: '/assets/images/exp-after.jpg',
      gallery: [
        { src: '/assets/images/exp-before.jpg', alt: 'Before image: plain ceramic vase with dried branches on a wooden table under flat lighting', caption: 'Before — flat light, beige wall, ordinary snapshot.' },
        { src: '/assets/images/exp-after.jpg', alt: 'After image: the same vase and branches in dramatic editorial lighting on a dark moody background', caption: 'After — controlled window light, navy backdrop, richer shadow.' }
      ],
      prompt: 'Keep the vase and branches unchanged. Replace the flat background with deep navy, add soft directional window light from the left, deepen shadows and keep one subtle lime accent. Preserve the product’s shape and proportions.',
      steps: [
        { title: 'Protect the product', text: 'Mask the vase and branches first. Anything that changes their shape or count is rejected.' },
        { title: 'Fix the light before the style', text: 'A single directional light source and a darker backdrop do most of the work.' },
        { title: 'Keep colour honest', text: 'The vase stays cream, not neon. Rich contrast is fine; a new product colour is not.' },
        { title: 'Inspect edges at full size', text: 'Check branch tips, reflections and contact shadows for halos or invented details.' },
        { title: 'Export with restraint', text: 'Compress for web and keep the original file. Buyers should see what they will receive.' }
      ],
      results: ['A more premium listing image with the same product geometry', 'A clear before/after that a client can approve quickly', 'A retouching checklist for future product sets'],
      takeaway: 'Good AI retouching makes the light better, not the product different.',
      duration: 'About 40 minutes', level: 'Beginner', date: '2026-10-18', featured: false,
      disclosure: 'Recorded sample. Both images were created for this prototype as an editorial before/after illustration; they are not outputs from the tools listed.'
    }
  ];

  const articles = [
    {
      slug: 'ai-tools-landscape-2026', title: 'The 2026 AI tool map: what changed and what to watch', category: 'News',
      excerpt: 'Several well-known tools changed names, pricing or status this year. Here is a practical map for teams that plan their stack in 2027.',
      cover: '/assets/images/cover-landscape.jpg', date: '2026-12-15', readTime: '6 min', author: 'NEXORA Editorial', featured: true,
      body: `The AI tool market changed faster than most buying cycles this year. Products were renamed, free tiers were removed and two high-profile tools were retired. A directory from January is already a poor map for December.

## What actually changed

We rechecked every tool in our catalog against official pages on 16 December 2026. Four changes matter most for buyers.

- **DALL·E 3 and Sora are retired.** OpenAI removed the DALL·E 3 API in May and ended the Sora apps and API later in the year. New projects should use current image and video products instead.
- **Some names changed.** Mistral’s Le Chat is now Vibe. Luma Dream Machine has evolved into Luma Agents. Windsurf is now Devin Desktop under Cognition.
- **Free tiers became stricter.** New Ideogram accounts start with zero free credits. Pika’s free account includes no generation credits. Tabnine no longer offers a free tier.
- **Free often means a trial.** Runway offers a one-time credit allowance. Several video tools have no standing free plan at all.

## What this means for a small team

Start with the job, not the brand. If you need a poster with readable text, test a tool built for lettering. If you need a five-second social clip, check whether the free allowance is recurring or one-time before you design a weekly workflow.

> A free trial tells you if a tool fits. A free tier tells you if it fits your budget. They are not the same thing.

## A sensible evaluation loop

- Pick one real brief from your next month of work.
- Run the same brief in two or three tools.
- Note quality, time spent fixing output and the real cost to use it commercially.
- Read the pricing page again before you subscribe.

## Watch list for the next quarter

Expect more bundling: AI features folded into software you already pay for, rather than sold as separate subscriptions. Expect fewer generous free tiers for video and voice, where generation costs remain high. And expect product names to keep moving, so link to pricing pages rather than screenshots in your internal wiki.

This article is editorial analysis. Product status was checked on official pages on 16 December 2026. Confirm current details with each provider before you buy.`
    },
    {
      slug: 'image-prompt-blueprint', title: 'A practical prompt blueprint for product visuals', category: 'Tutorials',
      excerpt: 'Six ingredients that make image prompts easier to repeat, review and hand over to a teammate.',
      cover: '/assets/images/exp-campaign.jpg', date: '2026-12-10', readTime: '7 min', author: 'NEXORA Editorial', featured: true,
      body: `Most weak image prompts are not too short. They are vague in the places that matter and specific in the places that do not. A good prompt works like a creative brief: it names the subject, sets the conditions and says what to avoid.

## The six-part blueprint

Use this order every time. It keeps the important decisions at the front.

- **Subject:** what is in the frame, described in plain nouns.
- **Context:** where it sits, what surrounds it and what is deliberately absent.
- **Light:** direction, softness and time of day.
- **Camera or medium:** photographic lens language, illustration style or print process.
- **Composition:** placement, crop and how much empty space you need.
- **Constraints:** what must not change, plus a short list of artefacts to avoid.

A filled-in example might read: “A matte ceramic bottle with a lime cap on a travertine plinth, warm ivory backdrop, soft directional daylight from the left, editorial product photograph, bottle on the right third with generous empty space on the left, no text, no extra props.”

## Keep variables locked

If you are producing a set, decide which parts of the prompt never change. For a product campaign that is usually the product description, light direction and backdrop. Then vary one thing at a time: camera angle, crop or a single prop. If you change three variables together, you will not know which one caused the improvement.

## Iterate in passes

Generate a small batch at the lowest useful resolution. Pick the best frame and describe what is wrong with it in concrete terms. “The bottle is too small and the shadow is cut off” is more useful than “make it better”. Fix one issue per pass.

> Prompts are not magic words. They are a short brief you can edit.

## Check before you polish

Look at hands, reflections, edges and any lettering. If a product label must be accurate, add it in a design tool after generation. For products that buyers will receive, keep the real colour and shape. AI should improve the light, not change the item.

## A reusable template

\`\`\`
[Subject] on/in [context]. [Light direction and quality].
[Medium or camera language]. [Placement and negative space].
No text. No extra props. Keep [must-not-change details] unchanged.
\`\`\`

Copy the structure, not the example. Your next campaign should start from its own brief.`
    },
    {
      slug: 'midjourney-vs-adobe-firefly', title: 'Midjourney vs Adobe Firefly: which image tool fits your workflow?', category: 'Comparisons',
      excerpt: 'One is built for bold visual character. The other lives inside a complete design ecosystem. Here is how to choose.',
      cover: '/assets/images/exp-compare-b.jpg', date: '2026-12-06', readTime: '8 min', author: 'NEXORA Editorial', featured: false,
      body: `Midjourney and Adobe Firefly are both strong image generators, but they solve different problems. Midjourney is a place to explore a look. Firefly is a set of AI features inside a wider creative toolkit. Neither is the “best” choice without a brief.

## Quick comparison

- **Pricing model:** Midjourney is paid only. Firefly is freemium with limited daily generations.
- **Platforms:** Midjourney runs on web and Discord. Firefly runs on web, mobile and inside Creative Cloud apps.
- **Core strength:** Midjourney offers distinctive art direction. Firefly offers generation plus editing in a familiar design ecosystem.
- **Editing:** Firefly includes generative fill and expand alongside generation. Midjourney has an editor and image-to-video tools.
- **Best for:** Midjourney suits concept art and mood. Firefly suits teams already working in Adobe apps.

## Where Midjourney wins

Midjourney is at its best when you want the software to bring a point of view. A short prompt can produce an image with mood, colour and composition that feels decided rather than assembled. For moodboards, campaign directions and stylised illustration, that speed is valuable.

The trade-off is access and precision. There is no standard free trial, so you must pay before you evaluate it. And when a layout needs exact text or a precise product shape, you will often finish the work in a design tool.

## Where Firefly wins

Firefly makes most sense for teams that already use Photoshop, Illustrator or Express. Generating a starting image, extending a background, filling a gap and then continuing in the same family of tools removes a handover step. The free tier also lets a designer test daily generations before asking for budget.

The limit is that the free tier is capped and the best models or partner models may need a paid plan. Output style can also feel more “safe” than Midjourney when a campaign needs a strong signature.

## How to decide

> If the question is “what could this campaign look like?”, start with Midjourney. If the question is “how do we finish this asset by Thursday?”, look at Firefly first.

Run one real brief through both. Count the frames you would actually use, the minutes spent fixing them and the monthly cost to use them commercially. That three-number comparison is more useful than any generic ranking.

Editorial comparison based on official product and pricing pages checked on 16 December 2026. Features and plans can change.`
    },
    {
      slug: 'elevenlabs-review-small-teams', title: 'ElevenLabs review: a practical voice toolkit for small teams', category: 'Reviews',
      excerpt: 'A clear look at what the free plan includes, where the paid tier matters and which jobs the platform handles well.',
      cover: '/assets/images/cover-voice.jpg', date: '2026-12-02', readTime: '6 min', author: 'NEXORA Editorial', featured: false,
      body: `ElevenLabs is less a single voice generator and more a toolkit: text-to-speech, voice cloning, dubbing, Studio and conversational agents. For a small team, the important question is not whether the voices sound good. It is which plan gives you the rights and capacity to use them.

## What you get

- Text-to-speech in a long list of languages, with a large voice library.
- Voice design and cloning tools.
- Dubbing and Studio for longer projects.
- Music and sound effects.
- APIs and SDKs for product teams building voice features.

## The free tier is an evaluation tier

The $0 plan is useful for testing voices and learning the editor. It is limited by monthly credits and does not include a commercial licence, instant voice cloning or the dubbing studio. If you are producing audio for a client or for a monetised channel, you need a paid plan.

That is not a reason to avoid the platform. It simply means your first paid month should be treated as part of the evaluation.

## Where it shines

Narration is the obvious use case, but the stronger workflow is revision. Regenerating one paragraph after a script change is minutes of work, not a new studio booking. Dubbing opens a practical route to translated versions of the same video. And the API means a product team can keep the same voice across on-screen and spoken experiences.

## What to watch

- **Pronunciation:** names, prices and acronyms need a listen at normal speed. Fixes may mean respelling or a short phonetic hint.
- **Rights:** confirm the plan level covers your use before you publish.
- **Voice choice:** the most impressive demo voice is not always the clearest for a long tutorial.
- **Cost control:** credits are finite. Draft in text, approve the script, then generate.

## Verdict

For teams producing narration, ads or localisation at a steady pace, ElevenLabs is a strong default. Start with a paid tier for real work, test two voices on your own script, and keep a simple approval step before full generation.

Editorial review. Product facts were checked against the official ElevenLabs pricing page on 16 December 2026.`
    },
    {
      slug: 'first-ai-writing-assistant', title: 'A beginner’s guide to choosing your first AI writing assistant', category: 'Beginner Guides',
      excerpt: 'ChatGPT, Claude, Gemini or a search-first tool? Match the assistant to the task instead of chasing a leaderboard.',
      cover: '/assets/images/hero-visual.jpg', date: '2026-11-27', readTime: '5 min', author: 'NEXORA Editorial', featured: true,
      body: `If you are choosing your first AI writing assistant, the biggest mistake is trying to find the one winner. The useful question is smaller: what kind of work do you do most often?

## Start with your most common task

- **General drafting and everyday questions:** ChatGPT is a broad default with apps on every major platform.
- **Long reports, careful editing and document analysis:** Claude is built for long context and structured writing.
- **Research with links and current sources:** Perplexity puts citations at the centre of the answer.
- **Work inside Google services:** Gemini connects naturally to search and Google’s ecosystem.

All four have free tiers. Try the one that matches your first task for a week before you pay for anything.

## A simple weekly test

- On Monday, write your real brief in one paragraph.
- Ask two assistants for the same deliverable.
- Edit both for ten minutes and see which one needed fewer structural changes.
- On Friday, do a fact-check pass on anything that will be published.

> The best assistant is the one whose first draft you rewrite least.

## Three habits that improve output

First, give context: audience, purpose, length and tone. Second, ask for an outline before a full draft when the piece is longer than a page. Third, use a separate conversation for fact-checking. A model is more likely to defend its first answer than to challenge it.

## What not to paste

Treat free consumer chats as public tools unless your plan and settings say otherwise. Do not paste confidential client data, personal information or unpublished financial results into a free account. Check your organisation’s policy first.

## When to pay

Pay when a free limit interrupts real work, or when you need advanced research, longer context or team controls. Until then, a free account plus a clear editing process is enough.`
    },
    {
      slug: 'automate-admin-without-big-budget', title: 'How a small team can automate admin work without a big budget', category: 'Tutorials',
      excerpt: 'A four-step method for finding one repetitive workflow worth automating, and testing it cheaply.',
      cover: '/assets/images/cover-workspace.jpg', date: '2026-11-20', readTime: '7 min', author: 'NEXORA Editorial', featured: false,
      body: `Automation projects fail when they start with a tool. They work when they start with a boring, repetitive task that has a clear trigger and a clear finish line.

## Step 1: List the repeats

For one week, note every task you do more than twice. Include the trigger (“new form response”), the steps (“copy details, check the CRM, send an email”) and the time it takes. Do not filter yet.

## Step 2: Pick one low-risk candidate

Look for a task that is frequent, rule-based and easy to check. “Send a welcome email when a form is submitted” is a good first candidate. “Decide which client to prioritise” is not.

- Avoid anything that moves money or deletes data in the first test.
- Avoid tasks where a mistake would embarrass a customer.
- Prefer a workflow where a human can inspect the first ten runs.

## Step 3: Map the happy path and one failure

Draw four boxes: trigger, check, action, record. Then write one failure case: what happens if the email is missing or the CRM record already exists? If you cannot explain the failure path, pick a simpler task.

## Step 4: Build a small prototype

Zapier is a practical place to start because it connects a very large number of apps without custom code. Its free plan has real limits (2-step Zaps and 100 tasks a month), so use it to prove the workflow before upgrading. The AI workflow builder can suggest a structure, but test every field inside the steps by hand.

If you already run HubSpot, its Breeze features may cover the same task inside the CRM. For teams that live in Notion, an Agent may handle the internal version. The right tool is the one that connects to the systems you already use.

## A simple pilot checklist

- Run the workflow in parallel with the manual process for one week.
- Count false triggers, missed records and time saved.
- Write a one-page handover: trigger, steps, who to contact when it fails.
- Only then turn off the manual version.

> Automate the task you understand, not the task you hope AI can figure out.

Start small. One reliable workflow that saves two hours a week is a better result than a grand plan that never leaves the whiteboard.`
    },
    {
      slug: 'runway-vs-google-veo', title: 'Runway vs Google Veo: choosing an AI video tool in 2026', category: 'Comparisons',
      excerpt: 'Both can produce striking shots. The difference is how you get started, what you can edit and how the cost behaves.',
      cover: '/assets/images/exp-video-1.jpg', date: '2026-11-14', readTime: '7 min', author: 'NEXORA Editorial', featured: false,
      body: `Runway and Google Veo are two of the most capable names in AI video. Choosing between them is less about a single “best model” and more about the workflow around the clip.

## Quick comparison

- **Pricing model:** Runway has a free plan with 125 one-time credits. Veo is freemium through Google Flow: free daily credits and Veo 3.1 Lite, with paid Google AI plans for more. Veo API access is paid.
- **Core strength:** Runway is a studio for generating and editing video. Veo focuses on cinematic generation with native audio and reference controls.
- **Editing:** Runway includes Aleph 2.0 for video editing inside the same product. Veo offers extension and first/last-frame guidance but is not a full editing suite.
- **Audio:** Veo generates clips with native audio. Runway also offers audio generation tools.
- **Platforms:** Runway has web, iOS, Android and an API. Veo is available through Flow, Gemini and Google Cloud.

## Start with Runway when…

You need to iterate on an existing clip. Editing generated footage is often the difference between a demo and a usable ad. A studio that can generate a shot, modify it and produce a cutdown in one place saves handovers.

Be careful with the free plan. The 125 credits are one-time, not monthly. Treat them as a trial.

## Start with Veo when…

You want a cinematic clip with sound from the first generation, or you need a native Google Cloud path for a production system. Flow’s free daily credits make it easy to test the look before paying.

The limitation is control over cost and availability. The API is paid-only and preview models can change. Check that the model you test is the one you can use in production.

## A two-tool test

Pick one 15-second product idea. Produce three shots in each tool. Count how many shots you would keep, how long each took to fix and what you would pay for a month of that work. Do not judge on a single cherry-picked demo.

> In video, the workflow matters more than the model. A clip you can edit is worth more than a clip you can only admire.

Editorial comparison. Product and pricing details were checked against official pages on 16 December 2026 and can change.`
    },
    {
      slug: 'check-ai-output-before-publish', title: 'Six checks to run on AI output before you publish', category: 'Beginner Guides',
      excerpt: 'A short checklist for facts, rights, brand voice, images and the small errors that erode trust.',
      cover: '/assets/images/exp-before.jpg', date: '2026-11-08', readTime: '5 min', author: 'NEXORA Editorial', featured: false,
      body: `AI output is a draft. That is not a criticism; every useful draft needs an editor. What changes with AI is the speed, so the checks need to be deliberate. Here are six that catch most problems.

## 1. Facts and figures

Every number, date, name and quotation should have a source. Check the primary source, not a summary of the source. If a tool provides citations, open at least the most important ones. If it does not, search independently.

## 2. The specific details

Models can smooth over details that do not exist: a policy that was never announced, a feature with a slightly wrong name, a price from last year. Compare product claims with the official page. For our own directory we record the verification date for this reason.

## 3. Image and audio artefacts

Zoom in. Check hands, teeth, glasses, reflections, text, logos and straight edges. Listen for odd pronunciation and clipped sentences. If the asset represents a real product, compare it with the real item or a real photo.

## 4. Rights and licences

Read the plan terms that apply to your account. Free plans often exclude commercial use, add watermarks or make outputs public. Keep the licence note with the project file. “It was generated” is not a licence.

## 5. Voice and tone

Read the piece aloud. Remove phrases you would never say. Check that headings make claims the body supports. A clear, plain style is harder to fake than a confident one.

## 6. Disclosure

Tell readers when an image is an illustration or a recorded example. Do not describe a static gallery as live generation. Do not invent testimonials, client logos or results. Trust is easier to keep than to rebuild.

> Publish only what you can defend, source and correct.

A five-minute checklist before publishing is cheaper than a correction after it.`
    },
    {
      slug: 'agentic-coding-product-teams', title: 'What agentic coding means for product teams', category: 'Industry',
      excerpt: 'Coding agents are moving from autocomplete to multi-step work. The useful change is not speed alone; it is how work is scoped and reviewed.',
      cover: '/assets/images/exp-video-3.jpg', date: '2026-10-30', readTime: '5 min', author: 'NEXORA Editorial', featured: false,
      body: `For a few years, AI coding help meant a better autocomplete. The current generation of tools can read a codebase, propose a plan, edit several files, run tests and open a pull request. GitHub Copilot, Cursor, Claude Code and Devin Desktop all move in this direction.

That shift changes the product team’s job more than it changes the syntax.

## From writing to scoping

When an agent can produce a patch quickly, the bottleneck becomes the quality of the task description. A useful ticket now includes the outcome, the constraints, the files or systems involved and a way to verify success. “Make checkout faster” is not a task. “Reduce the checkout total function to integer cents and add tests for 0%, 100% and rounding” is.

## Review is still human

Agents make plausible mistakes: a fix that handles the example but not the boundary, a refactor that quietly changes behaviour, a new dependency nobody approved. The teams getting value are not skipping review. They are reviewing smaller, better-scoped changes with clearer tests.

- Keep pull requests small enough to read in one sitting.
- Ask for the cause before the patch when a bug is subtle.
- Add tests that would fail before the change.
- Never let an agent merge its own work.

## What to measure

Do not measure lines of code. Measure cycle time, review rework and escaped bugs. A team that ships the same number of features with fewer review cycles has improved. A team that ships more code with more rework has just moved the cost.

> The agent writes the patch. The team still owns the product.

For individuals, the practical skill is delegation: describing a task clearly and checking it without reading every line twice. For managers, the practical skill is building a review culture that can absorb faster changes. Both are learnable, and both matter more than which editor wins this quarter.`
    }
  ];

  const requests = [
    {
      id: 'NX-SAMPLE', name: 'Sample request (demo)', email: 'sample@nexora.example', subject: 'Sample: image set for a product launch',
      service: 'AI Image Creation', message: 'This is a sample request so the admin dashboard is not empty. It was not sent by a customer. Delete it at any time.',
      status: 'New', createdAt: '2026-12-15T09:30:00.000Z', isSample: true
    }
  ];

  window.NEXORA_SEED_CONTENT = { version: 1, services: services, experiments: experiments, articles: articles, requests: requests };
})();
