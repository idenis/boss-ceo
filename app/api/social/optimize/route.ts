import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

const PLATFORM_GUIDANCE: Record<string, string> = {
  linkedin: `LinkedIn best practices:
- Professional, authoritative tone. Use storytelling with a clear hook in line 1.
- Break into short paragraphs (2–3 lines max). Use line breaks for scannability.
- End with a question or CTA to drive comments.
- 5–10 relevant hashtags at the end (e.g. #Leadership #AI #StartupGrowth).
- Optimal length: 800–1500 characters. Max: 3000.`,

  x: `X/Twitter best practices:
- Hook in the first 8 words. Be bold, provocative, or insightful.
- One clear idea per tweet. No fluff.
- Use 1–2 hashtags maximum. Don't spam.
- Strict 280 character limit — every word must earn its place.
- Conversational, direct voice. Threads welcome if content is rich.`,

  facebook: `Facebook best practices:
- Friendly, conversational tone. Speak to community, not prospects.
- Emotional storytelling resonates. Include relatable personal detail.
- Ask questions to boost engagement.
- 1–2 hashtags max. Emojis add warmth but don't overdo it.
- Optimal length: 40–80 words for best reach. Images drive 3x engagement.`,

  instagram: `Instagram best practices:
- Lead with a visually descriptive or emotional hook.
- Use line breaks and emojis to break up the caption.
- 10–30 hashtags in the first comment or at the caption end.
- Strong CTA: "Save this", "Tag a friend", "Double tap if you agree".
- Max caption: 2200 characters. Keep it tight and punchy.`,

  tiktok: `TikTok best practices:
- Extremely short: 100–150 character caption limit.
- Use trending sounds/hooks when possible.
- 3–5 hashtags: mix viral (#fyp #foryou) with niche tags.
- Direct, punchy, gen-Z friendly tone.
- Content does the talking — caption just adds context.`,

  youtube: `YouTube Shorts best practices:
- Title is critical: 60–70 characters, must include the core keyword.
- Be descriptive but SEO-optimized.
- Include a hook phrase that matches your video's first 3 seconds.
- Use 3–5 tags in the description.
- Max title: 100 characters.`,
};

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { content, platform } = body;

    if (!content || !platform) {
      return NextResponse.json({ error: 'content and platform are required' }, { status: 400 });
    }

    const guidance = PLATFORM_GUIDANCE[platform];
    if (!guidance) {
      return NextResponse.json({ error: `Unknown platform: ${platform}` }, { status: 400 });
    }

    // Try to use boss-proxy (Supabase Edge Function) to call Claude
    // Falls back to a simple local optimization if no auth
    const authHeader = request.headers.get('authorization') || '';
    const token = authHeader.replace('Bearer ', '');

    if (token && SB_URL) {
      try {
        const proxyRes = await fetch(`${SB_URL}/functions/v1/boss-proxy/chat`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            model: 'claude-3-haiku-20240307',
            max_tokens: 1024,
            messages: [
              {
                role: 'user',
                content: `You are BOSS Social, a social media content optimizer by Cintrico.

Platform: ${platform.toUpperCase()}
${guidance}

Original content:
"""
${content}
"""

Rewrite and optimize this content for ${platform}. Return ONLY a JSON object:
{
  "optimizedContent": "the rewritten post",
  "hashtags": ["tag1", "tag2", "tag3"],
  "characterCount": 0,
  "tips": ["one key tip about why this works"]
}`,
              },
            ],
          }),
        });

        if (proxyRes.ok) {
          const raw = await proxyRes.json();
          const text: string = raw?.content?.[0]?.text || raw?.text || '';
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return NextResponse.json(parsed);
          }
        }
      } catch {
        // Fall through to local optimization
      }
    }

    // Local fallback: basic platform-specific truncation + hashtag suggestions
    const maxLengths: Record<string, number> = {
      linkedin: 3000, x: 280, facebook: 500, instagram: 2200, tiktok: 150, youtube: 100,
    };
    const defaultHashtags: Record<string, string[]> = {
      linkedin: ['#Leadership', '#Business', '#Innovation', '#Growth', '#Entrepreneur'],
      x: ['#BuildInPublic', '#Tech'],
      facebook: ['#Business', '#Community'],
      instagram: ['#entrepreneur', '#business', '#growth', '#success', '#motivation'],
      tiktok: ['#fyp', '#foryou', '#business'],
      youtube: ['#Shorts', '#YouTube'],
    };

    const maxLen = maxLengths[platform] || 280;
    const optimized = content.length > maxLen ? content.slice(0, maxLen - 3) + '...' : content;
    const hashtags = defaultHashtags[platform] || [];

    return NextResponse.json({
      optimizedContent: optimized,
      hashtags,
      characterCount: optimized.length,
      tips: [`Add your Anthropic API key in Account settings to get AI-powered optimization for ${platform}.`],
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}
