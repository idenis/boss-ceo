// ─────────────────────────────────────────────────────────────
// BOSS Video · Events Templates
// 10 event video templates optimised for Kling / Veo3.
// Types imported from templates-business.ts.
// ─────────────────────────────────────────────────────────────

import type { VideoTemplate, TemplateScene } from './templates-business';

export const EVENT_TEMPLATES: VideoTemplate[] = [
  // ── 1. Wedding Invitation (30s) ──────────────────────────────
  {
    id: 'evt-wedding-invite',
    name: 'Wedding Invitation',
    category: 'events',
    subcategory: 'personal',
    description: 'Elegant and romantic digital wedding invitation video to share with guests.',
    duration: 30,
    style: 'fashion-luxury',
    music: 'cinematic',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['wedding', 'invitation', 'bride', 'groom', 'romantic', 'save the date', 'nuptials'],
    scenes: [
      {
        type: 'intro',
        duration: 7,
        prompt: 'Slow-motion white rose petals falling onto marble surface, elegant gold calligraphy script appearing, soft romantic bokeh background',
        textOverlay: { heading: '[Name] & [Name]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Couple silhouette in golden hour embrace, silk ribbon fluttering, soft watercolor wash transition revealing venue exterior at dusk',
        textOverlay: { heading: 'Together with their families', subheading: 'request the honor of your presence', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 9,
        prompt: 'Elegant invitation card flat-lay with floral arrangement, wax seal, ribbon, wedding details revealed in beautiful calligraphy overlay',
        textOverlay: { heading: '[Date] · [Time]', subheading: '[Venue Name] · [City]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 2. Birthday Celebration (30s) ────────────────────────────
  {
    id: 'evt-birthday',
    name: 'Birthday Celebration',
    category: 'events',
    subcategory: 'personal',
    description: 'Fun and joyful birthday video invite or highlight reel to share on social media.',
    duration: 30,
    style: 'disney-pixar',
    music: 'upbeat',
    aspectRatio: '9:16',
    tier: 'free',
    tags: ['birthday', 'celebration', 'party', 'invite', 'milestone', 'happy birthday', 'surprise'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'Colorful birthday balloons bursting into frame, confetti explosion, cheerful cartoon style with bouncy animation energy, name reveal',
        textOverlay: { heading: "It's [Name]'s Birthday! 🎂", position: 'center' },
        transition: 'zoom',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Birthday party scene montage: cake candles glowing, friends laughing, gifts being opened, birthday banner, warm festive atmosphere',
        textOverlay: { heading: "You're Invited to Celebrate!", subheading: '[Date] · [Time] · [Location]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 10,
        prompt: 'Birthday cake hero shot with sparkler candles, age number candle or balloon, joyful message appearing with party details',
        textOverlay: { heading: 'Join the fun!', subheading: 'RSVP to [Contact] by [Date]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 3. Conference Promo (45s) ────────────────────────────────
  {
    id: 'evt-conference-promo',
    name: 'Conference Promo',
    category: 'events',
    subcategory: 'professional',
    description: 'Drive attendance and excitement for an industry conference or summit.',
    duration: 45,
    style: 'neon-cyberpunk',
    music: 'dramatic',
    aspectRatio: '16:9',
    tier: 'pro',
    tags: ['conference', 'summit', 'B2B', 'industry', 'speakers', 'networking', 'tickets'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Epic conference stage reveal: massive LED backdrop lighting up with event name, packed audience silhouettes, spotlight sweep drama',
        textOverlay: { heading: '[Conference Name] [Year]', subheading: 'The industry event of the year', position: 'center' },
        transition: 'zoom',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Speaker lineup reveal: three headshot badges appearing with name and title, credibility-building cinematic portrait treatment',
        textOverlay: { heading: 'World-Class Speakers', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Highlights from previous year: attendees networking, panel discussions, award moments, crowd energy, building FOMO for this year',
        textOverlay: { heading: '[X,000]+ attendees · [X] speakers · [X] countries', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 11,
        prompt: 'Event venue exterior with city skyline, date and location badge appearing, early bird ticket countdown timer, urgency atmosphere',
        textOverlay: { heading: '[Date] · [City]', subheading: 'Early bird ends [date] · [website]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 4. Workshop Announcement (30s) ───────────────────────────
  {
    id: 'evt-workshop',
    name: 'Workshop Announcement',
    category: 'events',
    subcategory: 'professional',
    description: 'Drive signups for an in-person or virtual workshop with clarity and urgency.',
    duration: 30,
    style: 'corporate-clean',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['workshop', 'training', 'masterclass', 'hands-on', 'learn', 'registration', 'skills'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'Workshop facilitator in bright training room with participants visible behind, dynamic opening with whiteboard and engaged group energy',
        textOverlay: { heading: 'Live Workshop: [Topic]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Three outcome bullets animating in: what participants will make, learn, and leave with — hands-on process shots intercutting',
        textOverlay: { heading: "What you'll walk away with", position: 'top' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 10,
        prompt: 'Workshop details card with calendar, clock, seats remaining counter, register button pulsing — clean urgency visual',
        textOverlay: { heading: '[Date] · [Time] · Only [X] spots left', subheading: 'Register at [website]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 5. Fundraiser (45s) ──────────────────────────────────────
  {
    id: 'evt-fundraiser',
    name: 'Fundraiser',
    category: 'events',
    subcategory: 'nonprofit',
    description: 'Emotionally compelling fundraiser video that drives donations and event attendance.',
    duration: 45,
    style: 'photojournalism',
    music: 'cinematic',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['fundraiser', 'charity', 'nonprofit', 'donations', 'cause', 'social impact', 'gala'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Authentic documentary-style close-up of beneficiary or community being served, natural emotional lighting, real human connection',
        textOverlay: { heading: 'Every donation changes a life', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Montage of cause impact: real people affected, volunteers in action, community transformation moments, candid and powerful',
        textOverlay: { heading: 'The cause that connects us', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'stats',
        duration: 8,
        prompt: 'Impact numbers animating on clean dark background: lives touched, funds raised to date, goal progress bar, compelling mission data',
        textOverlay: { heading: 'Help us reach [goal]', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 15,
        prompt: 'Event gala or fundraising dinner preview: elegant venue, attendees dressed up, charity auction energy, celebratory purpose',
        textOverlay: { heading: 'Join Us · [Event Name]', subheading: '[Date] · [Venue] · [website/donate]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 6. Holiday Greeting (15s) ────────────────────────────────
  {
    id: 'evt-holiday-greeting',
    name: 'Holiday Greeting',
    category: 'events',
    subcategory: 'greeting',
    description: 'Warm and shareable holiday greeting from your brand to clients and community.',
    duration: 15,
    style: 'watercolor',
    music: 'chill',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['holiday', 'greeting', 'christmas', 'new year', 'seasonal', 'brand', 'warm'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Soft watercolor winter scene with falling snow, warm glowing lights, gentle animated snowflakes, peaceful and heartwarming atmosphere',
        textOverlay: { heading: 'Season\'s Greetings', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 5,
        prompt: 'Team or brand imagery in soft painterly style, faces or logo visible, warmth and community in the visual tone, gentle motion',
        textOverlay: { heading: 'From [Brand] to you and yours', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'outro',
        duration: 5,
        prompt: 'Brand logo on warm holiday background with soft ambient glow, new year message appearing, peaceful hopeful close',
        textOverlay: { heading: 'Wishing you joy, peace & prosperity', subheading: '[Year] · [Brand Name]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 7. Anniversary (30s) ─────────────────────────────────────
  {
    id: 'evt-anniversary',
    name: 'Anniversary',
    category: 'events',
    subcategory: 'milestone',
    description: 'Celebrate a business or personal anniversary milestone with a heartfelt highlight reel.',
    duration: 30,
    style: 'vintage-film',
    music: 'cinematic',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['anniversary', 'milestone', 'celebration', 'years', 'history', 'brand', 'journey'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'Vintage photo album opening to reveal first-day image: founding team, original product, or couple on day one — sepia nostalgia',
        textOverlay: { heading: '[X] Years of [Brand/Name]', subheading: 'A journey worth celebrating', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Rapid timeline montage: archival photos transitioning year by year, key milestones flashing, growth and evolution visual story',
        textOverlay: { heading: 'Look how far we have come', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 10,
        prompt: 'Present-day team or couple photo in warm light, anniversary badge overlay, thank you message, celebratory confetti or champagne',
        textOverlay: { heading: 'Thank you for being part of our story', subheading: '[Brand] · Est. [Year]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 8. Grand Opening (30s) ───────────────────────────────────
  {
    id: 'evt-grand-opening',
    name: 'Grand Opening',
    category: 'events',
    subcategory: 'business',
    description: 'Create buzz and drive foot traffic for a new business, store, or location opening.',
    duration: 30,
    style: 'neon-cyberpunk',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['grand opening', 'new store', 'launch', 'opening day', 'location', 'ribbon cutting', 'business'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'Ribbon-cutting moment in slow motion: golden scissors opening, crowd cheering, confetti burst, grand facade visible behind',
        textOverlay: { heading: "We're Open!", position: 'center' },
        transition: 'zoom',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Interior walkthrough of new space: showcasing key features, products, staff welcoming customers, bright and energetic atmosphere',
        textOverlay: { heading: '[Business Name] · [Location]', subheading: 'Now serving [City/Area]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 10,
        prompt: 'Grand opening offer badge appearing with special deal, business exterior shot, map pin and hours visible, invitation to visit',
        textOverlay: { heading: 'Grand Opening Special', subheading: '[Offer] · [Address] · [Hours]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 9. Team Event Recap (60s) ────────────────────────────────
  {
    id: 'evt-team-recap',
    name: 'Team Event Recap',
    category: 'events',
    subcategory: 'internal',
    description: 'Internal team event highlight reel for culture building, recruitment, and social sharing.',
    duration: 60,
    style: 'photojournalism',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['team', 'event', 'recap', 'company culture', 'team building', 'offsite', 'internal'],
    scenes: [
      {
        type: 'intro',
        duration: 7,
        prompt: 'Team arriving at event venue, first candid moments of excitement, group gathering energy, documentary real feel with handheld camera',
        textOverlay: { heading: '[Event Name] [Year]', subheading: '[Company Name] Team Event', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Team activity highlights: collaborative challenge, games, workshop moments, laughter and problem-solving, genuine candid energy',
        textOverlay: { heading: 'Better together', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Candid moments montage: group lunch, animated conversations, inside jokes, team bonding moments, natural unscripted joy',
        textOverlay: { heading: 'The moments between the agenda', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'testimonial',
        duration: 12,
        prompt: 'Two or three team members speaking candidly to camera, sharing what they enjoyed, honest and positive, no script feel',
        textOverlay: { heading: 'What the team said', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'outro',
        duration: 13,
        prompt: 'Group team photo with everyone smiling, arms around each other, brand logo lower third, fun celebratory final shot',
        textOverlay: { heading: 'Until next time', subheading: '[Company Name] · [Year]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 10. Concert / Show Promo (30s) ───────────────────────────
  {
    id: 'evt-concert-promo',
    name: 'Concert / Show Promo',
    category: 'events',
    subcategory: 'entertainment',
    description: 'High-energy concert or live show promo that sells tickets with atmosphere and excitement.',
    duration: 30,
    style: 'sports-action',
    music: 'dramatic',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['concert', 'show', 'live music', 'performance', 'tickets', 'gig', 'entertainment'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'Epic stage reveal: lights exploding outward, crowd roaring, performer silhouette center stage, slow-motion confetti cannon blast',
        textOverlay: { heading: '[Artist / Show Name]', position: 'center' },
        transition: 'zoom',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Live performance highlights reel: crowd surfing, light show, artist close-ups, audience singing along, electric atmosphere',
        textOverlay: { heading: 'Live. This [Month/Year].', subheading: '[Venue] · [City]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 10,
        prompt: 'Ticket purchase urgency: sold-out warning badge, date and venue locked in frame, dramatic countdown atmosphere, buy now pulse',
        textOverlay: { heading: 'Get Tickets Before They Sell Out', subheading: '[ticketing website]', position: 'center' },
        transition: 'fade',
      },
    ],
  },
];
