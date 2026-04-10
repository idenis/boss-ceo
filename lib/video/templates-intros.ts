// ─────────────────────────────────────────────────────────────
// BOSS Video · Intros & Outros Templates
// 10 intro/outro video templates optimised for Kling / Veo3.
// Types imported from templates-business.ts.
// ─────────────────────────────────────────────────────────────

import type { VideoTemplate, TemplateScene } from './templates-business';

export const INTROS_TEMPLATES: VideoTemplate[] = [
  // ── 1. YouTube Channel Intro (10s) ───────────────────────────
  {
    id: 'int-youtube-intro',
    name: 'YouTube Channel Intro',
    category: 'intros',
    subcategory: 'intro',
    description: 'High-energy 10-second channel intro that hooks viewers and establishes brand identity.',
    duration: 10,
    style: 'neon-cyberpunk',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['youtube', 'channel intro', 'opener', 'brand', 'content creator', 'vlog', 'subscribe'],
    scenes: [
      {
        type: 'intro',
        duration: 4,
        prompt: 'Dynamic kinetic typography explosion: channel name shattering into frame from darkness, particle burst reveal, electric neon energy',
        textOverlay: { heading: '[Channel Name]', position: 'center' },
        transition: 'zoom',
      },
      {
        type: 'content',
        duration: 3,
        prompt: 'Ultra-fast montage of channel content types: 6-8 clips at 0.5 seconds each, punchy cuts, energy building to peak excitement',
        textOverlay: { position: 'center' },
        transition: 'cut',
      },
      {
        type: 'outro',
        duration: 3,
        prompt: 'Channel logo slam on dark background with light sweep, tagline fading in below, clean branded end card ready for thumbnail overlay',
        textOverlay: { heading: '[Channel Name]', subheading: '[Tagline]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 2. Podcast Intro (15s) ───────────────────────────────────
  {
    id: 'int-podcast-intro',
    name: 'Podcast Intro',
    category: 'intros',
    subcategory: 'intro',
    description: 'Authoritative and memorable podcast opener for video podcasts and audiogram covers.',
    duration: 15,
    style: 'cinematic-film',
    music: 'corporate',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['podcast', 'intro', 'opener', 'show', 'audio', 'interview', 'host'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Podcast microphone close-up in dramatic Rembrandt lighting, sound wave animation rippling outward from mic, dark studio atmosphere',
        textOverlay: { heading: '[Podcast Name]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 6,
        prompt: 'Host portrait in podcast studio with warm lighting, show logo animating in, credentials and episode number lower third appearing',
        textOverlay: { heading: 'Episode [Number]: [Episode Title]', subheading: 'with [Guest Name]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'outro',
        duration: 4,
        prompt: 'Podcast cover art animating to full screen with platform logos below (Spotify, Apple, YouTube), subscribe badge pulsing',
        textOverlay: { heading: '[Podcast Name]', subheading: 'Subscribe wherever you listen', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 3. Webinar Intro (20s) ───────────────────────────────────
  {
    id: 'int-webinar-intro',
    name: 'Webinar Intro',
    category: 'intros',
    subcategory: 'intro',
    description: 'Professional webinar opener that sets context and builds credibility before the presenter begins.',
    duration: 20,
    style: 'corporate-clean',
    music: 'corporate',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['webinar', 'opener', 'intro', 'virtual event', 'presenter', 'professional', 'training'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'Clean corporate countdown animation from 3-2-1 with brand colors, professional event title card building in sequentially',
        textOverlay: { heading: '[Webinar Title]', subheading: 'Starting in just a moment...', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'Presenter headshot in professional oval badge, credentials text appearing: name, title, company logo — authoritative brand introduction',
        textOverlay: { heading: '[Presenter Name]', subheading: '[Title] at [Company]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 6,
        prompt: 'Three-topic agenda list animating in with numbered bullet points on clean branded slide, crisp professional typography',
        textOverlay: { heading: "Today's Agenda", position: 'top' },
        transition: 'fade',
      },
    ],
  },

  // ── 4. Logo Reveal (5s) ──────────────────────────────────────
  {
    id: 'int-logo-reveal',
    name: 'Logo Reveal',
    category: 'intros',
    subcategory: 'brand',
    description: 'Polished 5-second logo reveal to open videos, presentations, or brand content.',
    duration: 5,
    style: 'abstract-art',
    music: 'none',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['logo', 'reveal', 'brand', 'identity', 'opener', 'sting', 'bumper'],
    scenes: [
      {
        type: 'intro',
        duration: 2,
        prompt: 'Abstract fluid brand colors swirling in darkness, morphing organic shapes building in intensity, logo fragments visible in motion',
        textOverlay: { position: 'center' },
        transition: 'fade',
      },
      {
        type: 'outro',
        duration: 3,
        prompt: 'Fluid shapes coalesce into brand logo with light-sweep finisher, logo holds on clean background, subtle pulse then freeze',
        textOverlay: { heading: '[Brand Name]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 5. Subscribe Reminder Outro (10s) ────────────────────────
  {
    id: 'int-subscribe-outro',
    name: 'Subscribe Reminder Outro',
    category: 'intros',
    subcategory: 'outro',
    description: 'Clean end-card outro prompting viewers to subscribe, like, and enable notifications.',
    duration: 10,
    style: 'flat-design',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['subscribe', 'outro', 'end card', 'youtube', 'notification', 'bell', 'social media'],
    scenes: [
      {
        type: 'outro',
        duration: 4,
        prompt: 'Animated subscribe button pulsing red with bell icon ringing beside it, flat 2D bold design, energetic bounce animation',
        textOverlay: { heading: 'Subscribe for more!', position: 'center' },
        transition: 'zoom',
      },
      {
        type: 'outro',
        duration: 6,
        prompt: 'Channel branding end card layout: two video recommendation boxes on left, subscribe button center, channel icon with animation',
        textOverlay: { heading: 'Watch Next', subheading: 'Turn on notifications 🔔', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 6. Thank You Outro (10s) ─────────────────────────────────
  {
    id: 'int-thankyou-outro',
    name: 'Thank You Outro',
    category: 'intros',
    subcategory: 'outro',
    description: 'Warm and personal closing outro expressing gratitude and building viewer loyalty.',
    duration: 10,
    style: 'minimalist',
    music: 'chill',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['thank you', 'outro', 'end card', 'appreciation', 'closing', 'brand', 'personal'],
    scenes: [
      {
        type: 'outro',
        duration: 5,
        prompt: 'Creator or presenter on clean white background with warm soft box light, genuine smile and wave to camera, approachable closing',
        textOverlay: { heading: 'Thank you for watching!', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'outro',
        duration: 5,
        prompt: 'Minimalist brand end card: logo center, social handle icons appearing below, website URL fading in, clean white space composition',
        textOverlay: { heading: '[Brand Name]', subheading: '@[handle] · [website]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 7. Like / Share / Subscribe CTA (10s) ────────────────────
  {
    id: 'int-lss-cta',
    name: 'Like / Share / Subscribe CTA',
    category: 'intros',
    subcategory: 'outro',
    description: 'Animated triple CTA card for maximum engagement driving mid-video or end-video placement.',
    duration: 10,
    style: 'comic-book',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['like', 'share', 'subscribe', 'CTA', 'engagement', 'youtube', 'social media', 'action'],
    scenes: [
      {
        type: 'outro',
        duration: 4,
        prompt: 'Comic book action-panel style: three icons slamming into frame — thumbs up, share arrow, bell — each with bold action-line energy',
        textOverlay: { heading: 'LIKE · SHARE · SUBSCRIBE', position: 'center' },
        transition: 'zoom',
      },
      {
        type: 'outro',
        duration: 6,
        prompt: 'Three sequential animated callouts building: like button lighting up, share ripple spreading, subscribe bell ringing, cheerful payoff',
        textOverlay: { heading: "It helps more than you know!", subheading: 'New videos every [Day]', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 8. Coming Next Preview (15s) ─────────────────────────────
  {
    id: 'int-coming-next',
    name: 'Coming Next Preview',
    category: 'intros',
    subcategory: 'outro',
    description: 'Teaser preview for the next episode or video to maximize retention and return viewers.',
    duration: 15,
    style: 'cinematic-film',
    music: 'dramatic',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['coming next', 'teaser', 'preview', 'next episode', 'upcoming', 'series', 'retention'],
    scenes: [
      {
        type: 'outro',
        duration: 4,
        prompt: 'Dramatic title card on dark background: "Coming Next" text appearing with light-sweep animation, anticipation building',
        textOverlay: { heading: 'Coming Next...', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 7,
        prompt: 'Teaser clips from next video spliced together in rapid-cut preview montage, slightly desaturated with tension-building atmosphere',
        textOverlay: { heading: '[Next Video Title]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'outro',
        duration: 4,
        prompt: 'Release date and notification reminder on branded card, calendar icon, subscribe prompt with bell, clean and clear CTA',
        textOverlay: { heading: 'Subscribe so you don\'t miss it', subheading: 'Dropping [Day] at [Time]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 9. Brand Identity Reveal (15s) ───────────────────────────
  {
    id: 'int-brand-reveal',
    name: 'Brand Identity Reveal',
    category: 'intros',
    subcategory: 'brand',
    description: 'Premium brand identity opener revealing logo, tagline, and core visual identity.',
    duration: 15,
    style: 'fashion-luxury',
    music: 'cinematic',
    aspectRatio: '16:9',
    tier: 'pro',
    tags: ['brand', 'identity', 'reveal', 'logo', 'tagline', 'premium', 'corporate', 'rebrand'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Pitch black screen with single point of light expanding slowly, elegant anticipation build, absolute minimal motion, luxury tension',
        textOverlay: { position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 5,
        prompt: 'Brand colors bleeding in from edges like ink in water, logo shape emerging from negative space, refined and deliberate pace',
        textOverlay: { position: 'center' },
        transition: 'fade',
      },
      {
        type: 'outro',
        duration: 5,
        prompt: 'Full logo centered on brand color field, light sweep finisher left to right, tagline appearing below in elegant serif, holds and breathes',
        textOverlay: { heading: '[Brand Name]', subheading: '[Tagline]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 10. Show Opener (20s) ────────────────────────────────────
  {
    id: 'int-show-opener',
    name: 'Show Opener',
    category: 'intros',
    subcategory: 'intro',
    description: 'Full broadcast-quality show opener for a recurring series, talk show, or docuseries.',
    duration: 20,
    style: 'cinematic-film',
    music: 'dramatic',
    aspectRatio: '16:9',
    tier: 'pro',
    tags: ['show opener', 'series', 'broadcast', 'tv', 'recap', 'host', 'title sequence'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Cinematic series title card: show name building letter by letter with bold kinetic typography, dramatic production company sting',
        textOverlay: { heading: '[Show Name]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'Title sequence montage of key cast or contributors in stylized cinematic portraits, each name card appearing with lens flare accent',
        textOverlay: { heading: 'Season [X] · Episode [Y]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 4,
        prompt: 'Show brand world establishing visual: iconic recurring imagery, thematic motif, signature color palette in cinematic slow motion',
        textOverlay: { position: 'center' },
        transition: 'slide',
      },
      {
        type: 'outro',
        duration: 3,
        prompt: 'Show logo lock-up on dark cinematic background, production company logo appearing below, clean hold before content begins',
        textOverlay: { heading: '[Show Name]', subheading: 'A [Production Company] Production', position: 'center' },
        transition: 'fade',
      },
    ],
  },
];
