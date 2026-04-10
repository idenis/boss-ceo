// ─────────────────────────────────────────────────────────────
// BOSS Video · Scene Generator
// Converts a prompt into a structured VideoComposition.
// MVP: heuristic extraction (no API key required).
// With a key: calls boss-proxy → richer AI scenes.
// ─────────────────────────────────────────────────────────────

export interface StatItem {
  label: string;
  value: string;
  icon?: string;
}

export interface ChartPoint {
  label: string;
  value: number;
}

export interface VideoScene {
  id: string;
  type: 'title' | 'stat-card' | 'chart' | 'text-reveal' | 'comparison' | 'quote' | 'cta' | 'image' | 'video-clip';
  duration: number; // seconds
  content: {
    heading?: string;
    subheading?: string;
    stats?: StatItem[];
    chartData?: ChartPoint[];
    quote?: { text: string; author: string };
    bulletPoints?: string[];
    background?: string; // CSS gradient or hex
    ctaLabel?: string;
    ctaUrl?: string;
    mediaKeyword?: string; // keyword used to search stock media
  };
  animation: 'fadeIn' | 'slideUp' | 'typewriter' | 'countUp' | 'barGrow' | 'scaleIn';
  mediaUrl?: string;        // URL of stock image or video background
  mediaType?: 'image' | 'video'; // which kind of media
  mediaAttribution?: string; // Photographer / Pixabay credit (required)
  mediaSource?: 'pexels' | 'pixabay';
}

export interface VideoStyle {
  primaryColor: string;
  secondaryColor: string;
  fontFamily: string;
  theme: 'dark' | 'light' | 'gradient';
}

export interface VideoComposition {
  title: string;
  scenes: VideoScene[];
  totalDuration: number;
  narrationScript: string;
  style: VideoStyle;
}

// ── Helpers ──────────────────────────────────────────────────

function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

/** Extract numbers with optional labels from prompt text. */
function extractNumbers(text: string): Array<{ value: string; label: string }> {
  const results: Array<{ value: string; label: string }> = [];
  // Match patterns like: "30%", "$1.2M", "3x", "400,000 users", "90 seconds"
  const pattern = /(\$[\d,]+(?:\.\d+)?[kKmMbB]?|\d+(?:,\d+)*(?:\.\d+)?(?:%|x|k|K|M|B|m|b)?)\s*([a-zA-Z][a-zA-Z\s]{1,30})?/g;
  let m: RegExpExecArray | null;
  while ((m = pattern.exec(text)) !== null && results.length < 6) {
    const value = m[1];
    const rawLabel = (m[2] || '').trim();
    // Skip pure year numbers (2020-2029) as stats
    if (/^202[0-9]$/.test(value)) continue;
    const label = rawLabel.length > 3
      ? rawLabel.charAt(0).toUpperCase() + rawLabel.slice(1)
      : inferLabel(value, text, m.index);
    results.push({ value, label });
  }
  return results;
}

function inferLabel(value: string, text: string, pos: number): string {
  // Grab up to 4 words before the number
  const before = text.slice(Math.max(0, pos - 40), pos).trim();
  const words = before.split(/\s+/).slice(-3).join(' ');
  return words.length > 2 ? words : 'Metric';
}

/** Detect if the prompt describes a comparison. */
function detectComparison(text: string): { a: string; b: string } | null {
  const patterns = [
    /\b(before|old|without|traditional)\b.{0,40}\b(after|new|with|modern)\b/i,
    /\b(\w[\w\s]+)\s+vs\.?\s+(\w[\w\s]+)\b/i,
    /\b(rebase|merge|method\s*a|option\s*1)\b.{0,60}\b(merge|rebase|method\s*b|option\s*2)\b/i,
  ];
  for (const p of patterns) {
    const m = text.match(p);
    if (m) return { a: m[1] || 'Option A', b: m[2] || 'Option B' };
  }
  return null;
}

/** Pick a chart type keyword. */
function detectChartType(text: string): 'bar' | 'pie' | null {
  if (/pie\s*chart|donut|breakdown|share|portion/i.test(text)) return 'pie';
  if (/bar\s*chart|histogram|compar|ranking|top\s+\d/i.test(text)) return 'bar';
  return null;
}

/** Generate synthetic chart data when no real data is given. */
function makeSyntheticChart(topic: string): ChartPoint[] {
  const labels = [
    ['Q1', 'Q2', 'Q3', 'Q4'],
    ['Jan', 'Feb', 'Mar', 'Apr'],
    ['2021', '2022', '2023', '2024'],
    ['USA', 'UK', 'EU', 'APAC'],
  ];
  const chosen = labels[Math.floor(Math.random() * labels.length)];
  const base = 20 + Math.random() * 40;
  return chosen.map((label, i) => ({
    label,
    value: Math.round(base + i * (8 + Math.random() * 15)),
  }));
}

/** Choose a palette based on keywords. */
function choosePalette(text: string): VideoStyle {
  if (/startup|launch|pitch|product/i.test(text)) {
    return { primaryColor: '#6B5CE7', secondaryColor: '#EC4899', fontFamily: 'DM Sans', theme: 'dark' };
  }
  if (/science|tech|developer|code|git|api/i.test(text)) {
    return { primaryColor: '#0F8A8A', secondaryColor: '#5DCAA5', fontFamily: 'JetBrains Mono', theme: 'dark' };
  }
  if (/finance|revenue|growth|sales|business/i.test(text)) {
    return { primaryColor: '#2563EB', secondaryColor: '#06B6D4', fontFamily: 'DM Sans', theme: 'gradient' };
  }
  if (/education|teacher|school|learn/i.test(text)) {
    return { primaryColor: '#D85A30', secondaryColor: '#E8C86A', fontFamily: 'DM Sans', theme: 'light' };
  }
  return { primaryColor: '#6B5CE7', secondaryColor: '#5DCAA5', fontFamily: 'DM Sans', theme: 'dark' };
}

/** Extract a title from the prompt. */
function extractTitle(prompt: string): string {
  // Try to grab the first meaningful sentence fragment
  const cleaned = prompt.replace(/^(make|create|build|generate|produce)\s+(a\s+|an\s+)?/i, '');
  const sentence = cleaned.split(/[.!?\n]/)[0].trim();
  if (sentence.length < 80) return sentence.charAt(0).toUpperCase() + sentence.slice(1);
  // Fallback: first 60 chars
  return cleaned.slice(0, 60).trim() + '…';
}

/** Build a simple narration script. */
function buildNarration(scenes: VideoScene[], topic: string): string {
  const lines: string[] = [];
  for (const scene of scenes) {
    switch (scene.type) {
      case 'title':
        lines.push(`Welcome. Today we're exploring: ${scene.content.heading}.`);
        if (scene.content.subheading) lines.push(scene.content.subheading);
        break;
      case 'stat-card':
        if (scene.content.stats) {
          scene.content.stats.forEach((s) => lines.push(`${s.label}: ${s.value}.`));
        }
        break;
      case 'chart':
        lines.push(`Let's look at the data.`);
        break;
      case 'text-reveal':
        if (scene.content.bulletPoints) {
          lines.push(scene.content.bulletPoints.join(' · '));
        }
        break;
      case 'comparison':
        lines.push(
          `Comparing ${scene.content.stats?.[0]?.label ?? 'option A'} with ${scene.content.stats?.[1]?.label ?? 'option B'}.`
        );
        break;
      case 'quote':
        if (scene.content.quote) {
          lines.push(`"${scene.content.quote.text}" — ${scene.content.quote.author}`);
        }
        break;
      case 'cta':
        lines.push(scene.content.heading ?? 'Ready to learn more?');
        break;
      case 'image':
      case 'video-clip':
        if (scene.content.heading) lines.push(scene.content.heading);
        if (scene.content.subheading) lines.push(scene.content.subheading);
        break;
    }
  }
  return lines.join(' ');
}

// ── Main Generator ────────────────────────────────────────────

export function generateScenesHeuristic(prompt: string): VideoComposition {
  const style = choosePalette(prompt);
  const title = extractTitle(prompt);
  const numbers = extractNumbers(prompt);
  const comparison = detectComparison(prompt);
  const chartType = detectChartType(prompt);
  const scenes: VideoScene[] = [];

  // Scene 1: Title card
  scenes.push({
    id: uid(),
    type: 'title',
    duration: 4,
    content: {
      heading: title,
      subheading: 'Powered by BOSS Video',
      background: `linear-gradient(135deg, ${style.primaryColor}22, ${style.secondaryColor}22)`,
    },
    animation: 'fadeIn',
  });

  // Scene 2: Stat card (if numbers found)
  if (numbers.length >= 2) {
    scenes.push({
      id: uid(),
      type: 'stat-card',
      duration: 5,
      content: {
        heading: 'Key Numbers',
        stats: numbers.slice(0, 4).map((n) => ({ label: n.label, value: n.value, icon: '📊' })),
        background: style.theme === 'dark' ? '#0f0f1a' : '#f8f8ff',
      },
      animation: 'countUp',
    });
  }

  // Scene 3: Comparison (if detected)
  if (comparison) {
    scenes.push({
      id: uid(),
      type: 'comparison',
      duration: 6,
      content: {
        heading: 'Side by Side',
        stats: [
          { label: comparison.a, value: '✓ Better', icon: '⚡' },
          { label: comparison.b, value: '→ Standard', icon: '🔄' },
        ],
        background: style.theme === 'dark' ? '#0f0f1a' : '#ffffff',
      },
      animation: 'slideUp',
    });
  }

  // Scene 4: Chart (if chart detected or numbers exist)
  if (chartType || numbers.length > 1) {
    scenes.push({
      id: uid(),
      type: 'chart',
      duration: 6,
      content: {
        heading: 'The Data',
        chartData: makeSyntheticChart(prompt),
        background: style.theme === 'dark' ? '#0f0f1a' : '#f0f4ff',
      },
      animation: 'barGrow',
    });
  }

  // Scene 5: Text reveal — extract key concepts
  const keyPhrases = extractKeyPhrases(prompt);
  if (keyPhrases.length > 0) {
    scenes.push({
      id: uid(),
      type: 'text-reveal',
      duration: 5,
      content: {
        heading: 'Key Insights',
        bulletPoints: keyPhrases,
        background: style.theme === 'dark' ? '#0d0d1f' : '#fffdf7',
      },
      animation: 'typewriter',
    });
  }

  // Scene 6: CTA
  scenes.push({
    id: uid(),
    type: 'cta',
    duration: 4,
    content: {
      heading: 'Want more?',
      subheading: 'Upgrade to Cintrico Video Studio for MP4 export with AI visuals.',
      ctaLabel: 'Explore Cintrico →',
      ctaUrl: 'https://cintrico.com',
      background: `linear-gradient(135deg, ${style.primaryColor}, ${style.secondaryColor})`,
    },
    animation: 'scaleIn',
  });

  const totalDuration = scenes.reduce((s, sc) => s + sc.duration, 0);
  const narrationScript = buildNarration(scenes, prompt);

  return { title, scenes, totalDuration, narrationScript, style };
}

/** Pull 3-5 meaningful phrases from the prompt for text-reveal scene. */
function extractKeyPhrases(text: string): string[] {
  // Remove filler words, split into clauses, return top ones
  const cleaned = text
    .replace(/^(make|create|build|generate|produce|create)\s+(a\s+|an\s+)?/gi, '')
    .replace(/\b(the|a|an|of|in|and|or|to|for|with|that|this|is|are|was|were|it)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Split on commas, periods, and conjunctions
  const clauses = cleaned.split(/[,.]|\band\b|\bthat\b/i).map((c) => c.trim()).filter((c) => c.length > 12);

  const phrases: string[] = [];
  for (const c of clauses.slice(0, 5)) {
    const phrase = c.charAt(0).toUpperCase() + c.slice(1).toLowerCase();
    if (phrase.length <= 60) phrases.push(phrase);
  }
  return phrases.slice(0, 4);
}

// ── AI-backed generator (boss-proxy) ─────────────────────────

export async function generateScenesWithAI(
  prompt: string,
  token: string,
  supabaseUrl: string
): Promise<VideoComposition> {
  const systemPrompt = `You are BOSS Video, an AI video composition engine by Cintrico.
Given a prompt, output a structured JSON VideoComposition.

Rules:
- 4-6 scenes total
- Each scene has: id (short random string), type, duration (seconds), content, animation
- Types: title | stat-card | chart | text-reveal | comparison | quote | cta | image | video-clip
- For image/video-clip scenes, add "content.mediaKeyword" (1-3 words for stock search) and "mediaType" ("image" or "video")
- Animations: fadeIn | slideUp | typewriter | countUp | barGrow | scaleIn
- Keep heading text under 60 characters
- narrationScript should flow naturally when read aloud
- Choose a style palette matching the topic mood
- Return ONLY valid JSON, no markdown fences`;

  const userPrompt = `Generate a VideoComposition JSON for this prompt:
"${prompt}"

Return JSON matching this shape exactly:
{
  "title": "string",
  "scenes": [
    {
      "id": "abc1234",
      "type": "title",
      "duration": 4,
      "content": { "heading": "string", "subheading": "string", "background": "css gradient" },
      "animation": "fadeIn"
    }
  ],
  "totalDuration": 30,
  "narrationScript": "string",
  "style": {
    "primaryColor": "#6B5CE7",
    "secondaryColor": "#5DCAA5",
    "fontFamily": "DM Sans",
    "theme": "dark"
  }
}`;

  const res = await fetch(supabaseUrl + '/functions/v1/boss-proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
    body: JSON.stringify({
      provider: 'anthropic',
      app: 'video',
      model: 'claude-sonnet-4-20250514',
      max_tokens: 3000,
      system: systemPrompt,
      messages: [{ role: 'user', content: userPrompt }],
    }),
  });

  const data = await res.json();
  if (!res.ok || data.error) throw new Error(data.error || 'AI call failed');

  let text = '';
  if (data.content) {
    for (const block of data.content) {
      if (block.type === 'text') text += block.text;
    }
  }

  const match = text.match(/\{[\s\S]*\}/);
  if (!match) throw new Error('No JSON in AI response');

  const composition = JSON.parse(match[0]) as VideoComposition;
  return composition;
}

// ── Public API ────────────────────────────────────────────────

export interface GenerateOptions {
  prompt: string;
  duration?: number;
  token?: string;
  supabaseUrl?: string;
}

export async function generateComposition(opts: GenerateOptions): Promise<VideoComposition> {
  const { prompt, token, supabaseUrl } = opts;

  // If we have auth token + supabaseUrl → try AI generation first
  if (token && supabaseUrl) {
    try {
      return await generateScenesWithAI(prompt, token, supabaseUrl);
    } catch (err) {
      console.warn('[video] AI generation failed, falling back to heuristic:', err);
    }
  }

  // Fallback: heuristic
  return generateScenesHeuristic(prompt);
}
