// ─────────────────────────────────────────────────────────────
// BOSS Video · Animation Styles
// 20 prompt-prefix styles for AI video generation (Kling / Veo3).
// Import ANIMATION_STYLES and prepend the promptPrefix to any
// scene prompt before sending to the AI video API.
// ─────────────────────────────────────────────────────────────

export interface AnimationStyle {
  id: string;
  name: string;
  description: string;
  category: 'realistic' | 'cartoon' | '3d' | 'anime' | 'abstract' | 'cinematic';
  promptPrefix: string;
  thumbnail: string; // placeholder icon or emoji used in UI
  example: string;   // short example prompt using this style
}

export const ANIMATION_STYLES: AnimationStyle[] = [
  {
    id: 'cinematic-film',
    name: 'Cinematic Film',
    category: 'cinematic',
    description: 'Hollywood-grade cinematography with lens flares, shallow depth of field, and dramatic lighting.',
    promptPrefix:
      'Cinematic 4K film, anamorphic lens, shallow depth of field, golden-hour rim light, ' +
      'subtle lens flare, film grain 35mm, Dolby Vision color grading, epic wide establishing shot,',
    thumbnail: '🎬',
    example: 'Cinematic 4K film, anamorphic lens… CEO walks into glass boardroom overlooking city skyline at dusk.',
  },
  {
    id: '3d-lowpoly',
    name: '3D Lowpoly',
    category: '3d',
    description: 'Clean geometric low-polygon 3D world with flat shading and soft pastel palettes.',
    promptPrefix:
      'Low-poly 3D render, flat-shaded geometric polygons, soft ambient occlusion, ' +
      'pastel color palette, smooth camera orbit, no texture mapping, Blender render style,',
    thumbnail: '🔺',
    example: 'Low-poly 3D render… geometric mountain landscape rotating slowly with gradient sky.',
  },
  {
    id: 'disney-pixar',
    name: 'Disney / Pixar',
    category: 'cartoon',
    description: 'Warm, expressive 3D cartoon animation in the style of Pixar feature films.',
    promptPrefix:
      'Disney Pixar 3D animation style, expressive cartoon characters with big eyes, ' +
      'warm subsurface-scattered skin, exaggerated squash-and-stretch physics, ' +
      'vibrant saturated colors, smooth 24fps character animation,',
    thumbnail: '✨',
    example: 'Disney Pixar 3D animation… friendly robot character unboxes a glowing package in a colorful studio.',
  },
  {
    id: 'anime-ghibli',
    name: 'Anime / Ghibli',
    category: 'anime',
    description: 'Studio Ghibli–inspired hand-painted animation with lush nature and painterly clouds.',
    promptPrefix:
      'Studio Ghibli anime style, hand-painted watercolor backgrounds, soft cel shading, ' +
      'lush saturated greenery, fluffy cumulus clouds, gentle breeze particle effects, ' +
      'warm golden sunlight, 2D animation 24fps,',
    thumbnail: '🌸',
    example: 'Studio Ghibli anime style… young entrepreneur cycles through a flowering countryside town at sunrise.',
  },
  {
    id: 'minimalist',
    name: 'Minimalist',
    category: 'abstract',
    description: 'Ultra-clean white-space design with geometric shapes, thin lines, and restrained motion.',
    promptPrefix:
      'Minimalist motion design, pure white background, thin black geometric lines, ' +
      'single accent color highlight, negative space composition, subtle ease-in-out animations, ' +
      'flat 2D vector art, no clutter,',
    thumbnail: '⬜',
    example: 'Minimalist motion design… simple circle expands into a clean product icon on white background.',
  },
  {
    id: 'neon-cyberpunk',
    name: 'Neon Cyberpunk',
    category: 'cinematic',
    description: 'Dark rain-soaked streets with neon reflections, holographic UI, and electric color contrast.',
    promptPrefix:
      'Cyberpunk neon noir, rain-slicked dark streets, vivid neon-pink and electric-blue reflections, ' +
      'holographic HUD overlays, volumetric fog, blade runner aesthetic, ' +
      'high-contrast cinematic lighting, 4K ultra-detail,',
    thumbnail: '🌆',
    example: 'Cyberpunk neon noir… futuristic trading floor with floating holographic charts and neon price tickers.',
  },
  {
    id: 'watercolor',
    name: 'Watercolor',
    category: 'abstract',
    description: 'Dreamy watercolor paint strokes with soft bleed edges and organic paper texture.',
    promptPrefix:
      'Watercolor illustration, soft wet-on-wet paint bleeds, organic brushstroke edges, ' +
      'cream textured paper background, muted pastel washes, gentle color diffusion, ' +
      'hand-painted aesthetic, no hard outlines,',
    thumbnail: '🎨',
    example: 'Watercolor illustration… world map with ink-wash oceans and pastel continents slowly coming into view.',
  },
  {
    id: 'retro-vhs',
    name: 'Retro VHS',
    category: 'cinematic',
    description: '80s VHS tape aesthetic with scan lines, tracking artifacts, and washed-out retro color.',
    promptPrefix:
      'Retro VHS aesthetic, horizontal scan lines, chromatic aberration color fringing, ' +
      'tracking glitch artifacts, washed-out 1980s color palette, slight film burn, ' +
      'grainy low-fi video texture, nostalgic vintage mood,',
    thumbnail: '📼',
    example: 'Retro VHS aesthetic… gym workout montage with scan-line overlay and neon 80s title cards.',
  },
  {
    id: 'corporate-clean',
    name: 'Corporate Clean',
    category: 'realistic',
    description: 'Professional, crisp corporate video style with bright offices and polished brand colors.',
    promptPrefix:
      'Professional corporate video, bright clean office environment, polished brand aesthetic, ' +
      'natural soft-box lighting, shallow depth of field product focus, ' +
      'confident executive talent, high-saturation color grade, 4K sharp,',
    thumbnail: '🏢',
    example: 'Professional corporate video… diverse team collaborating around a glass conference table with city view.',
  },
  {
    id: 'flat-design',
    name: 'Flat Design',
    category: 'abstract',
    description: 'Modern flat 2D motion graphics with bold colors, clean iconography, and smooth transitions.',
    promptPrefix:
      'Flat 2D motion graphics, bold solid color fills, clean icon-style illustrations, ' +
      'smooth slide and scale transitions, Google Material palette, no shadows or gradients, ' +
      'modern infographic aesthetic,',
    thumbnail: '🟦',
    example: 'Flat 2D motion graphics… animated dashboard with colorful KPI tiles sliding into frame.',
  },
  {
    id: 'vintage-film',
    name: 'Vintage Film',
    category: 'cinematic',
    description: 'Classic 1950–70s film stock look with sepia tones, film grain, and soft vignette.',
    promptPrefix:
      'Vintage 16mm film, warm sepia-amber tone, heavy film grain, soft vignette edges, ' +
      'slightly overexposed highlights, hand-cranked shutter flicker, ' +
      'timeless documentary cinematography,',
    thumbnail: '🎞',
    example: 'Vintage 16mm film… founder walking through factory floor in warm sepia with grain overlay.',
  },
  {
    id: 'tech-scifi',
    name: 'Tech / Sci-Fi',
    category: '3d',
    description: 'Sleek science-fiction UI with holographic displays, data streams, and deep-space aesthetics.',
    promptPrefix:
      'Sci-fi tech visualization, dark space background, glowing holographic blue-white interface, ' +
      'floating data-stream particles, wireframe globe, pulsing circuit-board lines, ' +
      'lens-distortion camera, ultra-detailed CG,',
    thumbnail: '🚀',
    example: 'Sci-fi tech visualization… AI neural network expanding as glowing nodes in deep-space 3D environment.',
  },
  {
    id: 'nature-documentary',
    name: 'Nature Documentary',
    category: 'realistic',
    description: 'BBC Planet Earth–style wildlife cinematography with macro lenses and natural lighting.',
    promptPrefix:
      'Nature documentary style, BBC Planet Earth cinematography, macro lens close-up, ' +
      'natural golden-hour light, telephoto wildlife framing, ' +
      'lush green saturation, slow-motion 120fps, David Attenborough aesthetic,',
    thumbnail: '🌿',
    example: 'Nature documentary style… morning dew on a product surface shot macro with bokeh forest background.',
  },
  {
    id: 'architectural',
    name: 'Architectural',
    category: 'realistic',
    description: 'Precision architectural visualization with clean renders, ambient occlusion, and materials.',
    promptPrefix:
      'Architectural visualization, clean photorealistic render, ambient occlusion shadows, ' +
      'PBR materials and glass reflections, overcast even lighting, ' +
      'wide-angle rectilinear lens, neutral color palette, interior design quality,',
    thumbnail: '🏛',
    example: 'Architectural visualization… modern open-plan office with exposed concrete and floor-to-ceiling windows.',
  },
  {
    id: 'comic-book',
    name: 'Comic Book',
    category: 'cartoon',
    description: 'Bold ink-outline comic panels with halftone dots, dynamic action lines, and vivid flat colors.',
    promptPrefix:
      'Comic book style, thick black ink outlines, halftone dot shading, ' +
      'primary color fills with bold shadows, dynamic speed lines, ' +
      'panel-by-panel storytelling transitions, Marvel / DC aesthetic,',
    thumbnail: '💥',
    example: 'Comic book style… entrepreneur smashing through a wall of competitor logos with action speed lines.',
  },
  {
    id: 'photojournalism',
    name: 'Photojournalism',
    category: 'realistic',
    description: 'Gritty handheld documentary realism with natural light and authentic unposed moments.',
    promptPrefix:
      'Photojournalism documentary style, handheld camera movement, natural available light, ' +
      'authentic candid framing, slight motion blur for realism, ' +
      'desaturated true-to-life color grade, Magnum Photos aesthetic,',
    thumbnail: '📷',
    example: 'Photojournalism documentary style… startup team in candid conversation in a sunlit co-working space.',
  },
  {
    id: 'fashion-luxury',
    name: 'Fashion / Luxury',
    category: 'cinematic',
    description: 'High-fashion editorial with slow-motion glamour, rich fabrics, and aspirational aesthetics.',
    promptPrefix:
      'High-fashion luxury editorial, slow-motion 240fps silk fabric movement, ' +
      'deep rich color grading, dramatic chiaroscuro studio lighting, ' +
      'model confidence walk, aspirational lifestyle aesthetic, Vogue cinematography,',
    thumbnail: '💎',
    example: 'High-fashion luxury editorial… product reveal with silk cloth drop in slow motion against black velvet.',
  },
  {
    id: 'sports-action',
    name: 'Sports / Action',
    category: 'cinematic',
    description: 'High-energy sports cinematography with freeze-frames, slow-motion and dynamic tracking shots.',
    promptPrefix:
      'Sports action cinematography, high-speed 240fps slow-motion, dramatic freeze frame, ' +
      'tracking shot at athlete level, punchy contrast color grade, ' +
      'sweat and energy particle effects, adrenaline-pumping dynamic angle,',
    thumbnail: '⚡',
    example: 'Sports action cinematography… athlete bursts through finish-line tape in ultra-slow motion dust explosion.',
  },
  {
    id: 'food-lifestyle',
    name: 'Food / Lifestyle',
    category: 'realistic',
    description: 'Warm overhead food styling with steam, texture close-ups, and appetizing color treatment.',
    promptPrefix:
      'Food lifestyle photography video, warm overhead flat-lay composition, ' +
      'rising steam particle effects, macro texture close-up, ' +
      'appetizing warm color grade, natural linen and wood props, ' +
      'golden natural window light, ASMR satisfying aesthetic,',
    thumbnail: '🍽',
    example: 'Food lifestyle photography video… barista pouring latte art in slow motion with steam rising from cup.',
  },
  {
    id: 'abstract-art',
    name: 'Abstract Art',
    category: 'abstract',
    description: 'Generative fluid art with paint pours, morphing shapes, and vivid color fields.',
    promptPrefix:
      'Abstract generative art, fluid paint pour simulation, morphing organic shapes, ' +
      'vivid chromatic color fields, smooth liquid metal transitions, ' +
      'fractal detail zoom, no recognizable objects, pure aesthetic motion,',
    thumbnail: '🌀',
    example: 'Abstract generative art… brand colors swirling as paint pour, morphing into company logo silhouette.',
  },
];

/** Quick lookup by ID */
export const STYLE_MAP: Record<string, AnimationStyle> = Object.fromEntries(
  ANIMATION_STYLES.map((s) => [s.id, s])
);

/** Get prompt prefix for a given style ID (returns empty string if not found) */
export function getPromptPrefix(styleId: string): string {
  return STYLE_MAP[styleId]?.promptPrefix ?? '';
}

/** Filter styles by category */
export function getStylesByCategory(category: AnimationStyle['category']): AnimationStyle[] {
  return ANIMATION_STYLES.filter((s) => s.category === category);
}
