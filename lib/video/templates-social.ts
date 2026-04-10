// ─────────────────────────────────────────────────────────────
// BOSS Video · Social Media Templates (Phase 1)
// 20 social platform video templates.
// Scene prompts are optimised for Kling / Veo3 AI generation.
// Reference animation style IDs from animation-styles.ts.
// ─────────────────────────────────────────────────────────────

import type { VideoTemplate, TemplateScene } from './templates-business';

// Re-export the shared types so consumers can import from this file directly
export type { VideoTemplate, TemplateScene };

export const SOCIAL_TEMPLATES: VideoTemplate[] = [
  // ── 1. Instagram Reel 15s ────────────────────────────────────
  {
    id: 'social-ig-reel-15',
    name: 'Instagram Reel — 15 Seconds',
    category: 'social',
    subcategory: 'instagram',
    description: 'Ultra-short punchy Reel optimised for the first-3-second hook and vertical scroll.',
    duration: 15,
    style: 'fashion-luxury',
    music: 'upbeat',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['instagram', 'reel', '15 seconds', 'short form', 'vertical', 'hook'],
    scenes: [
      {
        type: 'intro',
        duration: 3,
        prompt: 'Extreme close-up product or face detail filling vertical frame, eye-catching movement, bright saturated colors to stop scroll',
        textOverlay: { heading: '[Bold Hook Statement]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'Fast-paced vertical montage of product in use, lifestyle context, three cuts maximum, trending aesthetic and lighting',
        textOverlay: { heading: '[Key message or feature]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 4,
        prompt: 'Clean product or brand close-up on simple background, logo or name visible, finger tapping link in bio animation overlay',
        textOverlay: { heading: 'Link in Bio', subheading: '@[handle]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 2. Instagram Reel 30s ────────────────────────────────────
  {
    id: 'social-ig-reel-30',
    name: 'Instagram Reel — 30 Seconds',
    category: 'social',
    subcategory: 'instagram',
    description: 'Mid-length Reel with hook, value delivery, and save/share call to action.',
    duration: 30,
    style: 'food-lifestyle',
    music: 'chill',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['instagram', 'reel', '30 seconds', 'vertical', 'lifestyle', 'engagement'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Vertical frame: surprising or satisfying reveal moment — unboxing, before/after, unexpected twist — immediate visual hook',
        textOverlay: { heading: '[Question or bold claim]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Behind-the-scenes process or product creation in vertical format, satisfying step-by-step, warm natural lighting',
        textOverlay: { heading: '[Step or insight #1]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Result or transformation revealed: finished product, happy outcome, satisfied reaction shot, aspirational vertical lifestyle',
        textOverlay: { heading: '[Step or insight #2]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Creator or product facing camera, thumbs up or smile, save and share gesture overlay animation, follow button pulse',
        textOverlay: { heading: 'Save This Post', subheading: 'Follow for more @[handle]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 3. Instagram Reel 60s ────────────────────────────────────
  {
    id: 'social-ig-reel-60',
    name: 'Instagram Reel — 60 Seconds',
    category: 'social',
    subcategory: 'instagram',
    description: 'Full-minute Reel for tutorials, storytelling, or deeper product education.',
    duration: 60,
    style: 'food-lifestyle',
    music: 'chill',
    aspectRatio: '9:16',
    tier: 'pro',
    tags: ['instagram', 'reel', '60 seconds', 'tutorial', 'storytelling', 'vertical'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Bold vertical hook: text on screen or creator looking directly into camera with confident statement, stop-scroll energy',
        textOverlay: { heading: '[Hook: "You need to know this…"]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Step 1 of tutorial or story: hands demonstrating, product in natural setting, clear action with warm vertical framing',
        textOverlay: { heading: 'Step 1: [Action]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Step 2 continuation with smooth vertical camera movement, close-up detail of technique or feature, natural light',
        textOverlay: { heading: 'Step 2: [Action]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Step 3 or climactic reveal: final result close-up, satisfying completion moment, beauty shot in vertical composition',
        textOverlay: { heading: 'The Result', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 13,
        prompt: 'Creator facing camera smiling, sharing final tip or insight, welcoming follow and save, warm personal connection',
        textOverlay: { heading: 'Save & Share This', subheading: 'New content every [day] @[handle]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 4. TikTok 15s ───────────────────────────────────────────
  {
    id: 'social-tiktok-15',
    name: 'TikTok — 15 Seconds',
    category: 'social',
    subcategory: 'tiktok',
    description: 'Trend-native TikTok with viral hook in first 2 seconds and sharp pacing.',
    duration: 15,
    style: 'sports-action',
    music: 'upbeat',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['tiktok', '15 seconds', 'viral', 'trending', 'short form', 'hook'],
    scenes: [
      {
        type: 'intro',
        duration: 3,
        prompt: 'Immediate action: dramatic gesture, surprising visual, jump cut energy — no slow intro, pure retention hook in vertical',
        textOverlay: { heading: '[Viral text hook]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'Ultra-fast trending aesthetic: quick cuts, satisfying transformation, trending audio sync implied, bold kinetic text on screen',
        textOverlay: { heading: '[Main content / value]', position: 'center' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 4,
        prompt: 'Creator face-to-face with camera, authentic reaction or point-to-comment CTA, relatable and high energy ending',
        textOverlay: { heading: 'Comment your thoughts', subheading: 'Follow @[handle]', position: 'bottom' },
        transition: 'cut',
      },
    ],
  },

  // ── 5. TikTok 30s ───────────────────────────────────────────
  {
    id: 'social-tiktok-30',
    name: 'TikTok — 30 Seconds',
    category: 'social',
    subcategory: 'tiktok',
    description: 'Slightly longer TikTok format for mini-tutorials, storytelling, and brand content.',
    duration: 30,
    style: 'comic-book',
    music: 'upbeat',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['tiktok', '30 seconds', 'tutorial', 'brand', 'entertainment', 'vertical'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Hook scene: creator or character in mid-action with curiosity gap — cut to just before the reveal, trending vertical energy',
        textOverlay: { heading: '[Hook question or statement]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Main content delivery in punchy cuts: maximum 3 seconds per clip, vertical handheld feel, authentic creator aesthetic',
        textOverlay: { heading: '[Key point #1]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'Punchline or revelation: the payoff from the hook, satisfying or surprising conclusion, trending visual language',
        textOverlay: { heading: '[Key point #2 / Payoff]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Creator points at camera then to comment section with knowing look, stitch or duet invitation, relatable sign-off',
        textOverlay: { heading: 'Stitch or Duet This', subheading: '@[handle] · #[hashtag]', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 6. LinkedIn Post Video 30s ──────────────────────────────
  {
    id: 'social-linkedin-30',
    name: 'LinkedIn Post Video — 30 Seconds',
    category: 'social',
    subcategory: 'linkedin',
    description: 'Professional square video built for LinkedIn feed scroll with auto-play captions.',
    duration: 30,
    style: 'corporate-clean',
    music: 'corporate',
    aspectRatio: '1:1',
    tier: 'free',
    tags: ['linkedin', 'professional', 'B2B', 'thought leadership', 'square', 'business'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Professional executive or founder in crisp square frame, direct confident address to camera, office or studio background',
        textOverlay: { heading: '[Bold professional claim]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Speaker delivers key insight with supporting B-roll: meeting room, product, team — professional square 1:1 composition',
        textOverlay: { heading: '[Key insight or data point]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 11,
        prompt: 'Speaker closes looking directly at camera, invites connection or comment, professional title card with headshot appears',
        textOverlay: { heading: 'What is your take?', subheading: 'Connect with [Name] on LinkedIn', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 7. LinkedIn Post Video 60s ──────────────────────────────
  {
    id: 'social-linkedin-60',
    name: 'LinkedIn Post Video — 60 Seconds',
    category: 'social',
    subcategory: 'linkedin',
    description: 'Full-minute LinkedIn video for detailed insights, case studies, and authority building.',
    duration: 60,
    style: 'corporate-clean',
    music: 'none',
    aspectRatio: '1:1',
    tier: 'pro',
    tags: ['linkedin', 'thought leadership', 'B2B', 'authority', '1 minute', 'professional'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'Professional in polished setting opens with a counterintuitive statement or surprising statistic, camera engaged',
        textOverlay: { heading: '[Counterintuitive hook]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 15,
        prompt: 'Problem framing with relevant B-roll: industry context, pain points visualized, credibility-building footage',
        textOverlay: { heading: '[Problem statement]', subheading: '[Supporting data]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 15,
        prompt: 'Solution or framework revealed: 3-point list animation, whiteboard drawing, or speaker walking through methodology',
        textOverlay: { heading: 'The Framework', subheading: '[Point 1] · [Point 2] · [Point 3]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'testimonial',
        duration: 12,
        prompt: 'Social proof moment: brief client quote on screen, result metric displayed, credibility signal for B2B audience',
        textOverlay: { heading: '"[Client result quote]"', subheading: '[Name, Title, Company]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 12,
        prompt: 'Speaker delivers clear invitation: DM, comment, or download, confident close, professional headshot title card',
        textOverlay: { heading: 'Drop a comment with [X]', subheading: 'DM me for the full guide', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 8. YouTube Short 60s ────────────────────────────────────
  {
    id: 'social-youtube-short-60',
    name: 'YouTube Short — 60 Seconds',
    category: 'social',
    subcategory: 'youtube',
    description: 'Vertical YouTube Short maximising watch time with strong hook and clear value.',
    duration: 60,
    style: 'sports-action',
    music: 'upbeat',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['youtube short', 'shorts', 'vertical', '60 seconds', 'youtube', 'subscribe'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Attention-grabbing vertical opener: creator jumping into action, surprising visual, bold text on screen within 1 second',
        textOverlay: { heading: '[Hook: "Wait for the end…"]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 20,
        prompt: 'Main value delivery: tutorial steps, story arc, or demonstration in vertical format, tight editing, no dead air',
        textOverlay: { heading: '[Main content]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 20,
        prompt: 'Continuation and build-up to payoff: keep viewer engaged with breadcrumb reveals, quick cuts, visual interest',
        textOverlay: { heading: '[Continued content]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 15,
        prompt: 'Payoff reveal followed by creator subscribe prompt with finger gesture, like button animation overlaid on screen',
        textOverlay: { heading: 'Subscribe for more', subheading: '[Channel name] · New videos [frequency]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 9. Twitter/X Video 30s ──────────────────────────────────
  {
    id: 'social-twitter-30',
    name: 'Twitter / X Video — 30 Seconds',
    category: 'social',
    subcategory: 'twitter',
    description: 'Widescreen horizontal video for X/Twitter with no-sound-first design and bold captions.',
    duration: 30,
    style: 'flat-design',
    music: 'none',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['twitter', 'X', 'horizontal', '30 seconds', 'muted autoplay', 'captions'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Bold horizontal opener designed for muted playback: large readable text over clean background, immediate visual statement',
        textOverlay: { heading: '[Bold tweet-style statement]', position: 'center' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 15,
        prompt: 'Data or insight delivered visually: animated chart, statistic reveal, or product demo in 16:9 with large caption text',
        textOverlay: { heading: '[Key data or claim]', subheading: '[Supporting detail]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 10,
        prompt: 'Clean brand logo on minimal background, reply or RT encouragement, thread announcement or link card preview',
        textOverlay: { heading: 'Full thread below', subheading: 'RT if this helped you', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 10. Facebook Ad 15s ─────────────────────────────────────
  {
    id: 'social-facebook-ad-15',
    name: 'Facebook Ad — 15 Seconds',
    category: 'social',
    subcategory: 'facebook',
    description: 'Square Facebook ad video optimised for feed placement with benefit-first messaging.',
    duration: 15,
    style: 'corporate-clean',
    music: 'upbeat',
    aspectRatio: '1:1',
    tier: 'pro',
    tags: ['facebook ad', 'paid social', 'advertising', '15 seconds', 'square', 'conversion'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Square product hero shot with bold benefit text overlay, muted-autoplay-ready design, immediate problem/solution hook',
        textOverlay: { heading: '[Pain point] Solved.', position: 'center' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 7,
        prompt: 'Quick product demo or social proof: happy customer, results screenshot, or feature highlight in square 1:1 frame',
        textOverlay: { heading: '[Key benefit]', subheading: '[Proof: X customers · X stars]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 4,
        prompt: 'Product with offer overlay: discount badge, free trial badge, or limited time text, Shop Now button styled in frame',
        textOverlay: { heading: '[Offer]', subheading: 'Shop Now · [website]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 11. Instagram Story 15s ─────────────────────────────────
  {
    id: 'social-ig-story-15',
    name: 'Instagram Story — 15 Seconds',
    category: 'social',
    subcategory: 'instagram',
    description: 'Full-screen vertical Story with tap-forward urgency and swipe-up CTA design.',
    duration: 15,
    style: 'fashion-luxury',
    music: 'upbeat',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['instagram story', 'story', '15 seconds', 'vertical', 'ephemeral', 'swipe up'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Vertical full-bleed lifestyle or product image animating in, text appearing from bottom, urgent and polished Story aesthetic',
        textOverlay: { heading: '[Story hook]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 7,
        prompt: 'Key message or product shown in vertical editorial style, clean typography, brand colors consistent with Instagram grid',
        textOverlay: { heading: '[Message or offer]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 4,
        prompt: 'Swipe-up chevron animation or tap-link sticker design area visible at bottom, CTA clear and action-oriented',
        textOverlay: { heading: 'Swipe Up', subheading: '[Offer or destination]', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 12. Facebook Reel 30s ───────────────────────────────────
  {
    id: 'social-facebook-reel-30',
    name: 'Facebook Reel — 30 Seconds',
    category: 'social',
    subcategory: 'facebook',
    description: 'Vertical Facebook Reel targeting the 35+ demographic with clear, high-contrast design.',
    duration: 30,
    style: 'corporate-clean',
    music: 'upbeat',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['facebook reel', 'facebook', '30 seconds', 'vertical', 'boomers', 'Gen X'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Clear legible vertical opener with large text and simple visual, welcoming and clear — designed for 35-55 age group',
        textOverlay: { heading: '[Clear hook statement]', position: 'top' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Main benefit or product shown clearly: no fast cuts, steady vertical framing, authentic real-world product usage scene',
        textOverlay: { heading: '[Main benefit]', subheading: '[Simple explanation]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 11,
        prompt: 'Friendly presenter or product on clean background, share and like icons shown clearly, community invitation tone',
        textOverlay: { heading: 'Share with Someone Who Needs This', subheading: 'Follow for more tips', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 13. Before / After Comparison 15s ──────────────────────
  {
    id: 'social-before-after-15',
    name: 'Before / After Comparison — 15 Seconds',
    category: 'social',
    subcategory: 'universal',
    description: 'High-impact split reveal showing transformation — ideal for beauty, fitness, product.',
    duration: 15,
    style: 'minimalist',
    music: 'dramatic',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['before after', 'transformation', 'comparison', 'results', 'fitness', 'beauty'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Left half frame frozen on "before" state — dull, messy, or problem state clearly visible — dramatic pause',
        textOverlay: { heading: 'BEFORE', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 7,
        prompt: 'Vertical wipe reveals "after" state transforming the frame — bright, clean, improved — visual shock and satisfaction',
        textOverlay: { heading: 'AFTER', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 4,
        prompt: 'Full after state with result metric overlaid: time taken, percentage improvement, or satisfaction score — share worthy',
        textOverlay: { heading: '[Result: "In just X days"]', subheading: '[website or @handle]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 14. Top 5 List 30s ──────────────────────────────────────
  {
    id: 'social-top5-30',
    name: 'Top 5 List — 30 Seconds',
    category: 'social',
    subcategory: 'universal',
    description: 'Rapid-fire numbered list video — high save-rate format for any niche.',
    duration: 30,
    style: 'flat-design',
    music: 'upbeat',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['top 5', 'list', 'tips', 'numbered', 'education', 'save this'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Bold number "5" animating onto vertical screen with exciting burst, immediately setting expectation for a list format',
        textOverlay: { heading: '5 [Things] You Need to Know', position: 'center' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 18,
        prompt: 'Rapid stacked list: each item (#5 to #1) revealed with countdown graphic, icon, and brief visual — 3-4 seconds each item',
        textOverlay: { heading: '#[N]: [Item]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 4,
        prompt: 'Number 1 reveal with extra emphasis: zoom in, sound effect implied, most valuable item held longer than others',
        textOverlay: { heading: '#1: [Best item]', position: 'center' },
        transition: 'zoom',
      },
      {
        type: 'cta',
        duration: 4,
        prompt: 'Creator or animated avatar inviting save gesture: bookmark icon animation, follow reminder, next list teaser',
        textOverlay: { heading: 'Save This List', subheading: 'Part 2 coming [day] @[handle]', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 15. How-To Quick Tip 30s ────────────────────────────────
  {
    id: 'social-howto-tip-30',
    name: 'How-To Quick Tip — 30 Seconds',
    category: 'social',
    subcategory: 'universal',
    description: 'Single clear tip or micro-tutorial — the highest-save format across all platforms.',
    duration: 30,
    style: 'food-lifestyle',
    music: 'chill',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['how to', 'tip', 'tutorial', 'hack', 'learn', 'education', 'quick tip'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Problem state shown in one shot: messy, broken, or frustrating situation in relatable vertical lifestyle setting',
        textOverlay: { heading: 'Did you know this hack?', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 18,
        prompt: 'Hands-on demonstration of the tip: clear step-by-step action in vertical frame, no fluff, satisfying competence shown',
        textOverlay: { heading: 'Here is How:', subheading: '[Step description]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 5,
        prompt: 'Result achieved: clean satisfying outcome, problem solved, visible before vs after without saying "before/after"',
        textOverlay: { heading: 'Done!', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 3,
        prompt: 'Creator smile-to-camera with save reminder, friendly and quick, no long sign-off — respect the viewer time',
        textOverlay: { heading: 'Save for Later', subheading: '@[handle]', position: 'bottom' },
        transition: 'cut',
      },
    ],
  },

  // ── 16. Quote of the Day 15s ────────────────────────────────
  {
    id: 'social-quote-15',
    name: 'Quote of the Day — 15 Seconds',
    category: 'social',
    subcategory: 'universal',
    description: 'Visually striking quote card video for daily posting and brand authority building.',
    duration: 15,
    style: 'abstract-art',
    music: 'cinematic',
    aspectRatio: '1:1',
    tier: 'free',
    tags: ['quote', 'motivation', 'inspiration', 'daily post', 'typography', 'mindset'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Abstract color field or gradient animating slowly, quote author name fading in at bottom, elegant and minimal start',
        textOverlay: { heading: '[Author Name]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 7,
        prompt: 'Quote text animating word by word in bold typography over textured or abstract background, deliberate slow reveal',
        textOverlay: { heading: '"[Full quote text]"', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 4,
        prompt: 'Quote fades leaving brand logo or handle, clean minimal closing frame inviting save and share, elegant typography',
        textOverlay: { heading: 'Save & Share', subheading: '@[handle] · #[topic]', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 17. Behind the Scenes 30s ───────────────────────────────
  {
    id: 'social-bts-30',
    name: 'Behind the Scenes — 30 Seconds',
    category: 'social',
    subcategory: 'universal',
    description: 'Authentic raw BTS content that humanises the brand and builds genuine connection.',
    duration: 30,
    style: 'photojournalism',
    music: 'chill',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['behind the scenes', 'BTS', 'authentic', 'candid', 'brand story', 'process'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Handheld vertical camera entering workspace or set from outside, raw and unpolished, curiosity-building POV movement',
        textOverlay: { heading: 'Come Behind the Scenes', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 16,
        prompt: 'Candid process montage: hands at work, team decision-making, product being made, mistakes and retakes visible authentically',
        textOverlay: { heading: '[What is being made]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 6,
        prompt: 'Finished result reveal followed by creator or team genuine reaction — no overacting, real satisfaction and pride',
        textOverlay: { heading: 'Worth it.', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 4,
        prompt: 'Creator looks casually at camera, candid invitation to follow for more BTS, no sales pressure, pure community vibe',
        textOverlay: { heading: 'Follow for more BTS', subheading: '@[handle]', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 18. Countdown / Launch Teaser 15s ──────────────────────
  {
    id: 'social-countdown-15',
    name: 'Countdown / Launch Teaser — 15 Seconds',
    category: 'social',
    subcategory: 'universal',
    description: 'Build anticipation for a product drop, event, or announcement with a teaser video.',
    duration: 15,
    style: 'neon-cyberpunk',
    music: 'dramatic',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['countdown', 'teaser', 'launch', 'anticipation', 'hype', 'product drop', 'event'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Dramatic dark screen with glowing countdown numbers: 3… 2… 1… dramatic lighting pulse, tension-building atmosphere',
        textOverlay: { heading: 'Coming [Date]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 6,
        prompt: 'Silhouette or blurred teaser glimpse of product or event: partially hidden, curiosity-inducing, do not fully reveal',
        textOverlay: { heading: 'Something Big Is Coming', subheading: 'Turn on notifications', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 4,
        prompt: 'Logo or brand reveal with date badge, notification bell animation, FOMO-inducing limited-access signal',
        textOverlay: { heading: '[Date] · Be First', subheading: 'Follow @[handle] for the drop', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 19. Meme / Trending 15s ─────────────────────────────────
  {
    id: 'social-meme-15',
    name: 'Meme / Trending Format — 15 Seconds',
    category: 'social',
    subcategory: 'universal',
    description: 'Ride a trending meme or audio format with brand-adapted content for virality.',
    duration: 15,
    style: 'comic-book',
    music: 'upbeat',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['meme', 'trending', 'viral', 'humor', 'relatable', 'pop culture'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Meme-format setup: relatable character or situation establishing expectation, exaggerated expression, vertical framing',
        textOverlay: { heading: '[Meme setup: "When you…"]', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 7,
        prompt: 'Punchline or subverted expectation: brand twist on the meme, product solves the meme problem, humor and authenticity',
        textOverlay: { heading: '[Brand punchline]', position: 'center' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 4,
        prompt: 'Quick tag-a-friend CTA frame: simple and casual, product or logo subtle, community sharing energy',
        textOverlay: { heading: 'Tag someone who needs this', subheading: '@[handle] · #[trending hashtag]', position: 'bottom' },
        transition: 'cut',
      },
    ],
  },

  // ── 20. Product Showcase 30s ────────────────────────────────
  {
    id: 'social-product-showcase-30',
    name: 'Product Showcase — 30 Seconds',
    category: 'social',
    subcategory: 'universal',
    description: 'Beautiful product hero video for social commerce — high conversion and share potential.',
    duration: 30,
    style: 'fashion-luxury',
    music: 'chill',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['product showcase', 'e-commerce', 'shop now', 'social commerce', 'product video', 'hero'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Product emerging from darkness into spotlight: dramatic 360-degree slow rotate, premium materials detail visible, vertical',
        textOverlay: { heading: '[Product Name]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Lifestyle context shot: product in use by aspirational user in beautiful setting, emotional connection and desire created',
        textOverlay: { heading: '[Key benefit or feeling]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Close-up detail feature montage: material texture, functional feature highlight, premium craftsmanship shown macro',
        textOverlay: { heading: '[Feature: "Crafted from…"]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 5,
        prompt: 'Product on clean background with price or offer badge, shop-now tap animation, urgency or scarcity signal if applicable',
        textOverlay: { heading: 'Shop Now', subheading: '[Price] · [website] · Free shipping', position: 'center' },
        transition: 'fade',
      },
    ],
  },
];

/** Quick lookup by template ID */
export const SOCIAL_TEMPLATE_MAP: Record<string, VideoTemplate> = Object.fromEntries(
  SOCIAL_TEMPLATES.map((t) => [t.id, t])
);

/** Filter by platform subcategory */
export function getSocialTemplatesByPlatform(platform: string): VideoTemplate[] {
  return SOCIAL_TEMPLATES.filter((t) => t.subcategory === platform);
}

/** Filter by aspect ratio */
export function getSocialTemplatesByRatio(ratio: '16:9' | '9:16' | '1:1'): VideoTemplate[] {
  return SOCIAL_TEMPLATES.filter((t) => t.aspectRatio === ratio);
}

/** Filter by max duration (seconds) */
export function getSocialTemplatesByMaxDuration(maxSeconds: number): VideoTemplate[] {
  return SOCIAL_TEMPLATES.filter((t) => t.duration <= maxSeconds);
}
