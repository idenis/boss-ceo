// ─────────────────────────────────────────────────────────────
// BOSS Video · Business Templates (Phase 1)
// 20 ready-made business video templates.
// Scene prompts are optimised for Kling / Veo3 AI generation.
// Reference animation style IDs from animation-styles.ts.
// ─────────────────────────────────────────────────────────────

export interface TemplateScene {
  type: 'intro' | 'content' | 'stats' | 'testimonial' | 'cta' | 'outro';
  duration: number; // seconds
  prompt: string;   // AI video generation prompt (style prefix excluded)
  textOverlay: {
    heading?: string;
    subheading?: string;
    position: 'center' | 'bottom' | 'top';
  };
  transition: 'fade' | 'slide' | 'zoom' | 'cut';
}

export interface VideoTemplate {
  id: string;
  name: string;
  category: string;
  subcategory: string;
  description: string;
  duration: number; // total seconds
  scenes: TemplateScene[];
  style: string;    // references AnimationStyle.id
  music: 'upbeat' | 'corporate' | 'cinematic' | 'chill' | 'dramatic' | 'none';
  aspectRatio: '16:9' | '9:16' | '1:1';
  tags: string[];
  tier: 'free' | 'pro';
}

export const BUSINESS_TEMPLATES: VideoTemplate[] = [
  // ── 1. Company Introduction ─────────────────────────────────
  {
    id: 'biz-company-intro',
    name: 'Company Introduction',
    category: 'business',
    subcategory: 'brand',
    description: 'Introduce your company with brand story, team, and core values in 60 seconds.',
    duration: 60,
    style: 'corporate-clean',
    music: 'corporate',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['company', 'introduction', 'brand', 'about us', 'corporate'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Modern glass-facade office building exterior, dawn light, logo sign illuminated, confident brand reveal with smooth camera push in',
        textOverlay: { heading: '[Company Name]', subheading: 'Who We Are', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Diverse professional team gathered in bright open-plan office, animated conversation, warm natural light through floor-to-ceiling windows',
        textOverlay: { heading: 'Built by People Who Care', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Close-up montage: hands typing, whiteboard strategy session, product prototype on desk, startup energy in creative workspace',
        textOverlay: { heading: 'Our Mission', subheading: '[One-line mission statement]', position: 'center' },
        transition: 'cut',
      },
      {
        type: 'stats',
        duration: 12,
        prompt: 'Clean corporate infographic animation, three key metrics counting up on dark background with accent color highlights',
        textOverlay: { heading: 'By the Numbers', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Team culture moment: casual team lunch, laughter, collaboration boards with sticky notes in bright creative studio',
        textOverlay: { heading: 'Our Values in Action', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Aerial drone rising above company building at golden hour, city horizon expanding, optimistic and aspirational wide shot',
        textOverlay: { heading: 'Ready to Work Together?', subheading: '[website] · [contact]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 2. Product Launch Announcement ──────────────────────────
  {
    id: 'biz-product-launch',
    name: 'Product Launch Announcement',
    category: 'business',
    subcategory: 'marketing',
    description: 'Generate buzz for a new product with a punchy 30-second launch reveal.',
    duration: 30,
    style: 'cinematic-film',
    music: 'dramatic',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['product launch', 'announcement', 'reveal', 'marketing', 'new product'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Dark studio, single spotlight illuminating a draped product silhouette, anticipation building, slow dolly forward',
        textOverlay: { heading: 'Something New Is Coming', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Product dramatically revealed as cloth drops away in slow motion, hero product rotating on pedestal, cinematic light sweep',
        textOverlay: { heading: '[Product Name]', subheading: 'Introducing the future of [category]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'Quick feature montage: close-up detail shots of product design, hands interacting with product, satisfied user reaction',
        textOverlay: { heading: 'Built Different', subheading: '[Key feature 1] · [Key feature 2] · [Key feature 3]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 7,
        prompt: 'Product floating on clean white background, brand logo fades in, confetti particle burst, celebratory energy',
        textOverlay: { heading: 'Available Now', subheading: 'Order at [website]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 3. Quarterly Results Summary ────────────────────────────
  {
    id: 'biz-quarterly-results',
    name: 'Quarterly Results Summary',
    category: 'business',
    subcategory: 'finance',
    description: 'Communicate quarterly performance to stakeholders with data-driven storytelling.',
    duration: 60,
    style: 'corporate-clean',
    music: 'corporate',
    aspectRatio: '16:9',
    tier: 'pro',
    tags: ['quarterly results', 'earnings', 'finance', 'investor relations', 'KPI'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Executive boardroom with city skyline view, polished table reflecting screen data, professional and authoritative atmosphere',
        textOverlay: { heading: 'Q[X] [Year] Results', subheading: '[Company Name]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'stats',
        duration: 12,
        prompt: 'Animated bar chart growing upward on dark background, revenue figures counting up in corporate blue-white palette',
        textOverlay: { heading: 'Revenue Performance', subheading: '+[X]% YoY growth', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'stats',
        duration: 10,
        prompt: 'Three circular metric gauges filling to target percentage on clean white card layout, professional data visualization',
        textOverlay: { heading: 'Key Metrics Achieved', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Confident executive presenting at glass whiteboard with upward trend data, engaged team listening, bright conference room',
        textOverlay: { heading: 'What Drove Growth', subheading: '[Top 3 factors]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Forward-looking product roadmap on large screen, team pointing at milestones, optimistic planning session energy',
        textOverlay: { heading: 'Q[X+1] Outlook', subheading: 'Guidance: [target]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'outro',
        duration: 8,
        prompt: 'Company logo on clean branded background, stock ticker animation below, professional outro with contact IR details',
        textOverlay: { heading: 'Investor Relations', subheading: '[ir@company.com] · [website]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 4. Team Introduction ────────────────────────────────────
  {
    id: 'biz-team-intro',
    name: 'Team Introduction',
    category: 'business',
    subcategory: 'culture',
    description: 'Put faces to names and showcase the talent behind your company.',
    duration: 45,
    style: 'corporate-clean',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['team', 'people', 'culture', 'introduction', 'meet the team'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'Wide shot of smiling diverse team gathered around a shared workspace, casual and energetic group photo come-to-life',
        textOverlay: { heading: 'Meet the Team', subheading: '[Company Name]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Series of individual portrait close-ups with name-badge lower-thirds: each person waves or nods at camera, bright clean background',
        textOverlay: { heading: 'Leadership', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Open-plan team collaboration: engineers at dual monitors, designer sketching, marketers brainstorming on whiteboard',
        textOverlay: { heading: 'The People Building [Product]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Candid culture moments: team celebrating a win, birthday cake in kitchen, casual ping-pong game, genuine laughter',
        textOverlay: { heading: 'Life at [Company]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 9,
        prompt: 'Full team photo outdoors in front of headquarters, confident and diverse, sunny day with brand banner visible',
        textOverlay: { heading: 'Want to join us?', subheading: '[careers page]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 5. Office Tour ──────────────────────────────────────────
  {
    id: 'biz-office-tour',
    name: 'Office Tour',
    category: 'business',
    subcategory: 'culture',
    description: 'Virtual walkthrough of your workspace — great for recruiting and culture content.',
    duration: 45,
    style: 'architectural',
    music: 'chill',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['office tour', 'workspace', 'culture', 'recruitment', 'behind the scenes'],
    scenes: [
      {
        type: 'intro',
        duration: 7,
        prompt: 'Smooth tracking shot through glass lobby entrance, modern reception desk, plants and natural light, welcoming atmosphere',
        textOverlay: { heading: 'Welcome to [Company HQ]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Drone-style fly-through of open-plan workspace with sit-stand desks, cable-managed monitors, collaborative pods',
        textOverlay: { heading: 'Where Ideas Happen', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Kitchen and social area with espresso bar, comfortable lounge seating, people chatting during break in bright space',
        textOverlay: { heading: 'Recharge & Connect', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Conference room with glass walls, large 4K display, people in animated meeting, natural daylight and city view',
        textOverlay: { heading: 'Meeting Spaces', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 8,
        prompt: 'Wide overhead shot of entire floor plan visible from mezzanine, bustling productive energy, vibrant company culture',
        textOverlay: { heading: 'This Could Be Your Office', subheading: 'See open roles at [careers link]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 6. Client Testimonial ───────────────────────────────────
  {
    id: 'biz-testimonial',
    name: 'Client Testimonial',
    category: 'business',
    subcategory: 'social proof',
    description: 'Build trust with a polished client success story.',
    duration: 30,
    style: 'corporate-clean',
    music: 'chill',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['testimonial', 'case study', 'client success', 'review', 'social proof'],
    scenes: [
      {
        type: 'intro',
        duration: 5,
        prompt: 'Professional headshot portrait of client in their office, confident and approachable, shallow depth of field',
        textOverlay: { heading: '[Client Name]', subheading: '[Title] at [Company]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'testimonial',
        duration: 12,
        prompt: 'Talking-head interview style: client speaking directly to camera, engaged and confident, branded pull-quote lower-third visible',
        textOverlay: { heading: '"[Key quote from client]"', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'stats',
        duration: 7,
        prompt: 'Clean animated result metrics: percentage improvement, time saved, revenue gained — counting up on branded card',
        textOverlay: { heading: 'The Results', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Client smiling and shaking hands with company rep, partnership logo lockup appears, professional and warm atmosphere',
        textOverlay: { heading: 'Your Success Story Starts Here', subheading: '[website/contact]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 7. Case Study ───────────────────────────────────────────
  {
    id: 'biz-case-study',
    name: 'Case Study',
    category: 'business',
    subcategory: 'social proof',
    description: 'Deep-dive case study showing the problem, solution, and measurable outcomes.',
    duration: 90,
    style: 'corporate-clean',
    music: 'corporate',
    aspectRatio: '16:9',
    tier: 'pro',
    tags: ['case study', 'success story', 'results', 'ROI', 'B2B'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Client company headquarters exterior, then transition to client team at work, establishing their industry context',
        textOverlay: { heading: '[Client Company] × [Your Company]', subheading: 'A Case Study', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 15,
        prompt: 'Frustrated team in chaotic legacy workflow: stacks of paper, slow loading screens, stressed employees, problem visualization',
        textOverlay: { heading: 'The Challenge', subheading: '[Problem statement]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 15,
        prompt: 'Discovery and onboarding montage: handshake, product demo on laptop, implementation team collaborating with client',
        textOverlay: { heading: 'Our Approach', subheading: '[Solution overview]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'testimonial',
        duration: 12,
        prompt: 'Client stakeholder talking-head interview, relaxed and credible, professional office backdrop with subtle brand elements',
        textOverlay: { heading: '"[Quote about solution]"', subheading: '[Name, Title]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'stats',
        duration: 15,
        prompt: 'Four key result metrics revealed sequentially on dark branded background: efficiency, cost, revenue, satisfaction scores',
        textOverlay: { heading: 'The Results', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 15,
        prompt: 'Happy client team celebrating milestone, looking at positive data on dashboard, high-five and smiles, success atmosphere',
        textOverlay: { heading: 'What Changed', subheading: '[Impact summary]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 10,
        prompt: 'Dual logo lockup on clean branded background, partnership visual, professional outro with website and contact CTA',
        textOverlay: { heading: 'Ready for Your Own Results?', subheading: '[website] · [email]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 8. Corporate Culture Video ──────────────────────────────
  {
    id: 'biz-culture',
    name: 'Corporate Culture Video',
    category: 'business',
    subcategory: 'culture',
    description: 'Showcase your company values, energy, and what makes your workplace special.',
    duration: 60,
    style: 'cinematic-film',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['culture', 'values', 'employer brand', 'workplace', 'diversity'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Fast-cut montage of company life: laughter, product wins, team huddles, office energy — all in warm cinematic grade',
        textOverlay: { heading: 'This Is [Company Name]', position: 'center' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Employee sharing their personal motivation at camera, informal setting, genuine and unscripted energy, diverse voices',
        textOverlay: { heading: 'Why We Do This', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Values visualization: word wall animation of company values, then employees embodying each — teamwork, innovation, integrity',
        textOverlay: { heading: 'Our Core Values', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Quarterly all-hands celebration, CEO on stage, team applauding, energy and pride of shared achievement visible',
        textOverlay: { heading: 'Celebrating Together', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'DEI moment: diverse faces, accessibility accommodations visible, inclusive events, authentic representation of company',
        textOverlay: { heading: 'Everyone Belongs Here', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Energetic team cheer or fist-bump circle, then freeze frame on smiling group, brand logo appears as final frame',
        textOverlay: { heading: 'Come Build With Us', subheading: '[careers page]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 9. Recruitment / Hiring Video ──────────────────────────
  {
    id: 'biz-recruitment',
    name: 'Recruitment / Hiring Video',
    category: 'business',
    subcategory: 'hr',
    description: 'Attract top talent with a compelling look at why people love working at your company.',
    duration: 60,
    style: 'corporate-clean',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['recruitment', 'hiring', 'jobs', 'career', 'employer brand', 'HR'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Busy, energized open-plan office, team walking through space with purpose, modern headquarters with brand signage',
        textOverlay: { heading: 'We Are Hiring', subheading: 'Join [Company Name]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Employee testimonials rapid-fire: three people say one-sentence reason they love working there, natural and unscripted',
        textOverlay: { heading: 'Hear It From the Team', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Benefits visualization: health insurance icon, flexible hours clock, remote work setup, learning stipend books, equity chart',
        textOverlay: { heading: 'What We Offer', subheading: '[Top 4 benefits]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'stats',
        duration: 10,
        prompt: 'Company growth metrics animation: team size, offices, product users, YoY growth — momentum and trajectory communicated',
        textOverlay: { heading: 'Growing Fast', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Learning and development: employee presenting at internal talk, online course on screen, mentorship conversation in cafe',
        textOverlay: { heading: 'Grow Your Career Here', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 8,
        prompt: 'Team photo on rooftop or exterior, energetic and welcoming, brand colors visible in setting, aspirational wide shot',
        textOverlay: { heading: 'Your Next Chapter Starts Here', subheading: 'Apply at [careers link]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 10. Investor Pitch ──────────────────────────────────────
  {
    id: 'biz-investor-pitch',
    name: 'Investor Pitch',
    category: 'business',
    subcategory: 'finance',
    description: 'Tell your investor story with market size, traction, team, and vision in 90 seconds.',
    duration: 90,
    style: 'cinematic-film',
    music: 'cinematic',
    aspectRatio: '16:9',
    tier: 'pro',
    tags: ['investor', 'pitch', 'fundraising', 'VC', 'startup', 'Series A'],
    scenes: [
      {
        type: 'intro',
        duration: 10,
        prompt: 'Dramatic macro shot of a problem the product solves — congested city, frustrated user, broken system — visceral and real',
        textOverlay: { heading: '[The Problem]', subheading: '[Market pain in one line]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Product demo on sleek device: smooth UX flow, feature highlight, satisfied user reaction, clean tech aesthetic',
        textOverlay: { heading: 'Our Solution', subheading: '[Product name + tagline]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'stats',
        duration: 12,
        prompt: 'TAM/SAM/SOM market circles expanding on dark background, $XB market size numbers counting up, authoritative data viz',
        textOverlay: { heading: '$[X]B Market Opportunity', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'stats',
        duration: 12,
        prompt: 'Traction dashboard: MRR growth curve steep upward, user count, retention heatmap, NPS score — startup momentum evidence',
        textOverlay: { heading: 'Traction', subheading: '[X]% MoM growth · [X] paying customers', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Competitive landscape 2x2 matrix animating in: competitors plotted, company positioned in top-right leadership quadrant',
        textOverlay: { heading: 'Why We Win', subheading: 'Unfair advantages: [1] [2] [3]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Founder team portraits in confident split-screen: each with name, title, logos of previous companies or schools',
        textOverlay: { heading: 'The Team', subheading: 'Ex-[Google/McKinsey/YC] founders', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Use-of-funds roadmap: animated timeline with milestone markers — product, scale, expansion phases in 18 months',
        textOverlay: { heading: 'Use of Funds', subheading: 'Raising $[X]M to reach [milestone]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 8,
        prompt: 'Founder looking directly into camera, composed and visionary, city skyline behind, natural confidence and conviction',
        textOverlay: { heading: 'Join Us in Building the Future', subheading: '[investor@company.com]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 11. Partnership Announcement ────────────────────────────
  {
    id: 'biz-partnership',
    name: 'Partnership Announcement',
    category: 'business',
    subcategory: 'marketing',
    description: 'Announce a new strategic partnership with energy and mutual credibility.',
    duration: 30,
    style: 'corporate-clean',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['partnership', 'announcement', 'collaboration', 'alliance', 'joint venture'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'Two brand logos side by side, slowly coming together with a subtle spark or plus symbol, clean white background',
        textOverlay: { heading: '[Company A] + [Company B]', subheading: 'A New Partnership', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Representatives from both companies shaking hands across a conference table, both teams smiling, official partnership energy',
        textOverlay: { heading: 'Better Together', subheading: '[What the partnership delivers]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'Split screen showing complementary strengths: left side Company A product, right side Company B product, then merging',
        textOverlay: { heading: 'Combined Value', subheading: '[Key benefit to customers]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Joint event or co-branded product shot with both logos prominently displayed, celebratory confetti or champagne toast',
        textOverlay: { heading: 'Starting [Date]', subheading: 'Learn more at [link]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 12. Award Celebration ───────────────────────────────────
  {
    id: 'biz-award',
    name: 'Award Celebration',
    category: 'business',
    subcategory: 'brand',
    description: 'Celebrate a company award or recognition with pride and social shareability.',
    duration: 30,
    style: 'cinematic-film',
    music: 'dramatic',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['award', 'recognition', 'achievement', 'celebration', 'milestone'],
    scenes: [
      {
        type: 'intro',
        duration: 7,
        prompt: 'Trophy or award plaque slowly revealed under spotlight, dramatic lighting, gold gleam, powerful and prestigious moment',
        textOverlay: { heading: 'We Won!', subheading: '[Award Name] [Year]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Team erupts in celebration: cheering, clapping, hugging in open office, genuine joy and pride, confetti falling',
        textOverlay: { heading: 'This Is Your Win Too', subheading: 'Thank you, team', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 7,
        prompt: 'Award ceremony moment: executive accepting trophy on stage, podium, audience applause, prestige and recognition',
        textOverlay: { heading: 'Recognized by [Awarding Body]', subheading: '[Category]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Company logo with award badge overlaid, clean branded outro, social share call-to-action with hashtag',
        textOverlay: { heading: 'Share the News', subheading: '#[hashtag] · [website]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 13. Year in Review ──────────────────────────────────────
  {
    id: 'biz-year-in-review',
    name: 'Year in Review',
    category: 'business',
    subcategory: 'brand',
    description: 'Recap the year with highlights, milestones, wins, and gratitude.',
    duration: 90,
    style: 'cinematic-film',
    music: 'cinematic',
    aspectRatio: '16:9',
    tier: 'pro',
    tags: ['year in review', 'annual recap', 'highlights', 'milestones', '2024 recap'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Countdown calendar flipping to the year, then montage flash of key moments from each quarter, cinematic grade',
        textOverlay: { heading: '[Year]: A Year to Remember', subheading: '[Company Name]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'January-March highlights fast montage: product launch, team photo, press coverage screenshot, milestone on whiteboard',
        textOverlay: { heading: 'Q1 Highlights', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'April-June montage: conference booth, partnership signing, team offsite, customer celebration event scenes',
        textOverlay: { heading: 'Q2 Highlights', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'July-September montage: new office opening, product feature shipped, media coverage, company all-hands excitement',
        textOverlay: { heading: 'Q3 Highlights', position: 'top' },
        transition: 'cut',
      },
      {
        type: 'stats',
        duration: 15,
        prompt: 'Full-year metrics dashboard animating: users, revenue, team size, countries, NPS score — all counting up triumphantly',
        textOverlay: { heading: 'The Numbers That Defined [Year]', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 15,
        prompt: 'Team celebration at year-end party, founders toasting, team in high spirits, warm golden party lighting',
        textOverlay: { heading: 'None of This Without You', subheading: 'Thank you to every customer and teammate', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 10,
        prompt: 'New year sunrise time-lapse over city skyline, optimistic forward-looking energy, brand logo reveal on horizon',
        textOverlay: { heading: 'Here is to [Year+1]', subheading: '[company.com]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'outro',
        duration: 6,
        prompt: 'Clean branded endscreen with logo, year badge, social handles, and subscribe/follow call to action',
        textOverlay: { heading: '[Company Name]', subheading: '@[handle] · [website]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 14. CEO Message ─────────────────────────────────────────
  {
    id: 'biz-ceo-message',
    name: 'CEO Message',
    category: 'business',
    subcategory: 'leadership',
    description: 'Authentic video message from the CEO for stakeholders, employees, or social media.',
    duration: 45,
    style: 'corporate-clean',
    music: 'none',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['CEO', 'message', 'leadership', 'communication', 'vision', 'town hall'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'CEO at executive desk or standing in front of office, professional yet approachable, direct eye contact to camera',
        textOverlay: { heading: '[CEO Name]', subheading: 'CEO, [Company Name]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'CEO speaking confidently with natural hand gestures, well-lit professional setting, credible and personable delivery',
        textOverlay: { heading: '[Key message theme]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'B-roll intercut: team working, product in use, company mission in action — supporting the CEO narrative visually',
        textOverlay: { heading: '[Supporting point or quote]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 11,
        prompt: 'CEO closes with direct camera address, warm but authoritative, leaning slightly forward, final confident statement',
        textOverlay: { heading: '[Closing message]', subheading: '[CEO Name] · [Company]', position: 'bottom' },
        transition: 'fade',
      },
    ],
  },

  // ── 15. Brand Story ─────────────────────────────────────────
  {
    id: 'biz-brand-story',
    name: 'Brand Story',
    category: 'business',
    subcategory: 'brand',
    description: 'The origin story of your company — the why behind the what.',
    duration: 60,
    style: 'cinematic-film',
    music: 'cinematic',
    aspectRatio: '16:9',
    tier: 'pro',
    tags: ['brand story', 'origin', 'founder story', 'mission', 'why', 'about'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Nostalgic montage: garage, basement, or early office where company started, old photos, humble beginnings, vintage warmth',
        textOverlay: { heading: 'It Started with a Problem', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 14,
        prompt: 'Founder in candid storytelling mode, conversational setting, sharing the frustration that led to the company being started',
        textOverlay: { heading: 'The Moment Everything Changed', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Early days montage: first prototype, first customer meeting, small scrappy team, breakthrough moment celebration',
        textOverlay: { heading: 'Building from Scratch', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Growth journey: office expansion time-lapse, team size growing, product evolving, customers multiplying across a map',
        textOverlay: { heading: 'Growing Together', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'Present day: thriving headquarters, successful diverse team, product used globally — mission being fulfilled visibly',
        textOverlay: { heading: 'Today and Beyond', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Company logo slow reveal on clean background, emotional music swell, brand tagline appears with quiet confidence',
        textOverlay: { heading: '[Brand Tagline]', subheading: '[company.com]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 16. Service Explainer ───────────────────────────────────
  {
    id: 'biz-service-explainer',
    name: 'Service Explainer',
    category: 'business',
    subcategory: 'marketing',
    description: 'Clearly explain what your service does, who it is for, and why it matters.',
    duration: 60,
    style: 'flat-design',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['explainer', 'service', 'how it works', 'SaaS', 'product demo', 'overview'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Animated character struggling with a relatable problem: endless spreadsheets, missed deadlines, confused expression',
        textOverlay: { heading: 'Sound Familiar?', subheading: '[Pain point statement]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Product logo bursts into frame with a friendly animation, problem transforms into solution, bright cheerful colors',
        textOverlay: { heading: 'Introducing [Service Name]', subheading: '[One-line value proposition]', position: 'center' },
        transition: 'zoom',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Step-by-step animated UI walkthrough: onboarding screen, key feature #1 in action, result achieved — clean flat design',
        textOverlay: { heading: 'Step 1: [Action]', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Feature #2 animated demo: data syncing, automation running, dashboard updating in real time, satisfying completion',
        textOverlay: { heading: 'Step 2: [Action]', position: 'top' },
        transition: 'slide',
      },
      {
        type: 'stats',
        duration: 10,
        prompt: 'Result state: three benefit icons with brief descriptions animating in sequence — save time, save money, grow revenue',
        textOverlay: { heading: 'The Outcome', subheading: '[Customers save X hours per week]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 8,
        prompt: 'Happy animated character using product successfully, thumbs up, product logo with pricing or trial CTA visible below',
        textOverlay: { heading: 'Start Free Today', subheading: '[website] · No credit card required', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 17. Corporate Training Intro ────────────────────────────
  {
    id: 'biz-training-intro',
    name: 'Corporate Training Intro',
    category: 'business',
    subcategory: 'hr',
    description: 'Engaging opening for internal training videos that sets expectations and tone.',
    duration: 30,
    style: 'flat-design',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['training', 'onboarding', 'learning', 'L&D', 'corporate education', 'HR'],
    scenes: [
      {
        type: 'intro',
        duration: 7,
        prompt: 'Animated learning journey: lightbulb turning on, book opening, skill icons orbiting a central character, educational energy',
        textOverlay: { heading: '[Training Module Name]', subheading: 'A [Company Name] Training', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Friendly instructor or HR manager addressing camera warmly, welcoming learner, professional yet encouraging setting',
        textOverlay: { heading: 'What You Will Learn', subheading: '[3 learning objectives]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 7,
        prompt: 'Module chapter icons appearing one by one on timeline: chapters 1 through 4 with progress bar filling, clean design',
        textOverlay: { heading: 'This Module: [X] mins', subheading: '[X] chapters · Quiz at the end', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Animated play button and progress bar appear, learner-ready state, branded opening slate with company logo',
        textOverlay: { heading: 'Let Us Get Started', subheading: 'Press play on Chapter 1 →', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 18. Company Milestone ───────────────────────────────────
  {
    id: 'biz-milestone',
    name: 'Company Milestone',
    category: 'business',
    subcategory: 'brand',
    description: 'Celebrate a major company milestone — customers, revenue, years in business.',
    duration: 45,
    style: 'cinematic-film',
    music: 'dramatic',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['milestone', 'anniversary', 'celebration', '1 million users', '10 years', 'achievement'],
    scenes: [
      {
        type: 'intro',
        duration: 8,
        prompt: 'Dramatic number reveal: large glowing digits counting up to milestone number, dark background, spotlight, anticipation',
        textOverlay: { heading: '[Milestone Number]', subheading: '[What it represents]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Journey montage: early days photos dissolving into present day footage, growth arc visible through time-lapse cuts',
        textOverlay: { heading: 'The Journey Here', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Team and customer celebration: office party, confetti, milestone banner, customer video messages playing on screen',
        textOverlay: { heading: 'Thank You', subheading: 'To every customer who made this possible', position: 'center' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'Founder or CEO emotional and proud, speaking gratitude directly to camera, authentic and personal moment',
        textOverlay: { heading: '[Message from founder]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'cta',
        duration: 5,
        prompt: 'Milestone badge animation with company logo, confetti burst, share CTA appears — designed for social media virality',
        textOverlay: { heading: 'Share Our Story', subheading: '#[hashtag] · [company.com]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 19. Office Opening / Reopening ──────────────────────────
  {
    id: 'biz-office-opening',
    name: 'Office Opening / Reopening',
    category: 'business',
    subcategory: 'brand',
    description: 'Announce and celebrate the opening or reopening of a new office location.',
    duration: 30,
    style: 'architectural',
    music: 'upbeat',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['office opening', 'new location', 'expansion', 'grand opening', 'real estate'],
    scenes: [
      {
        type: 'intro',
        duration: 6,
        prompt: 'Ribbon-cutting ceremony or doors swinging open on a bright modern new office, excitement on team faces, daylight',
        textOverlay: { heading: 'We Are Open!', subheading: '[City / Location Name]', position: 'center' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 10,
        prompt: 'Walkthrough tour of new empty office: clean lines, fresh fitout, brand colors in furnishings, full-height windows',
        textOverlay: { heading: 'Our New Home', subheading: '[Address / Floor / Building]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'First day activity: team unboxing equipment, setting up desks, laughing in new space, energy of a fresh start',
        textOverlay: { heading: 'Day One Energy', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Aerial shot of building exterior with city context, address text overlay, invitation to visit or contact for events',
        textOverlay: { heading: 'Come Visit Us', subheading: '[Full address] · [maps link]', position: 'center' },
        transition: 'fade',
      },
    ],
  },

  // ── 20. Thought Leadership Intro ────────────────────────────
  {
    id: 'biz-thought-leadership',
    name: 'Thought Leadership Intro',
    category: 'business',
    subcategory: 'marketing',
    description: 'Position an executive or brand as an authority in their field with a punchy opener.',
    duration: 45,
    style: 'cinematic-film',
    music: 'cinematic',
    aspectRatio: '16:9',
    tier: 'free',
    tags: ['thought leadership', 'expert', 'authority', 'LinkedIn', 'speaker', 'keynote'],
    scenes: [
      {
        type: 'intro',
        duration: 7,
        prompt: 'Expert walking confidently onto a stage or into an elegant office, purposeful movement, dramatic lighting, quiet authority',
        textOverlay: { heading: '[Expert Name]', subheading: '[Title] · [Company]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Expert speaking directly on a topic they own, engaging hand gestures, confident eye contact, intelligent and credible',
        textOverlay: { heading: '[Topic / Thesis Statement]', position: 'bottom' },
        transition: 'cut',
      },
      {
        type: 'content',
        duration: 12,
        prompt: 'Supporting B-roll: industry context, data visualization, real-world footage relevant to expert insight being shared',
        textOverlay: { heading: '[Key Insight]', subheading: '[Brief supporting data point]', position: 'bottom' },
        transition: 'fade',
      },
      {
        type: 'content',
        duration: 8,
        prompt: 'Expert at conference or industry event: on panel, shaking hands with peers, surrounded by knowledge atmosphere',
        textOverlay: { heading: '[Expert credentials / speaking history]', position: 'bottom' },
        transition: 'slide',
      },
      {
        type: 'cta',
        duration: 6,
        prompt: 'Expert looks to camera with knowing smile, confident and inviting, brand or publication logo appears alongside',
        textOverlay: { heading: 'Follow [Expert Name] for More', subheading: '@[handle] · [website]', position: 'center' },
        transition: 'fade',
      },
    ],
  },
];

/** Quick lookup by template ID */
export const BUSINESS_TEMPLATE_MAP: Record<string, VideoTemplate> = Object.fromEntries(
  BUSINESS_TEMPLATES.map((t) => [t.id, t])
);

/** Filter by subcategory */
export function getBusinessTemplatesBySubcategory(subcategory: string): VideoTemplate[] {
  return BUSINESS_TEMPLATES.filter((t) => t.subcategory === subcategory);
}

/** Filter by tier */
export function getBusinessTemplatesByTier(tier: 'free' | 'pro'): VideoTemplate[] {
  return BUSINESS_TEMPLATES.filter((t) => t.tier === tier);
}
