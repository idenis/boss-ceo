import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

/**
 * BOSS LinkedIn Intel — AI Topic Suggestions API
 * Uses Claude via boss-proxy to generate related, contrarian,
 * emerging, and dark-horse topic suggestions.
 */

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// ── Simple cache to avoid repeat AI calls ───────────────
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 30 * 60 * 1000; // 30 min

export async function POST(request: NextRequest) {
  // ── Auth ──────────────────────────────────────────────
  const authHeader = request.headers.get('authorization') || '';
  const token = authHeader.replace('Bearer ', '');

  if (!token) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  const sb = createClient(SB_URL, SB_ANON);
  const { data: { user }, error: authError } = await sb.auth.getUser(token);

  if (authError || !user) {
    return NextResponse.json({ error: 'Invalid authentication' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { topic, savedSearches } = body;

    if (!topic || typeof topic !== 'string') {
      return NextResponse.json({ error: 'Missing topic' }, { status: 400 });
    }

    // ── Check cache ──────────────────────────────────────
    const cacheKey = `suggest:${topic.toLowerCase().trim()}`;
    const cached = cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_TTL) {
      return NextResponse.json({ ...cached.data, cached: true });
    }

    // ── Build prompt ─────────────────────────────────────
    const savedContext = savedSearches && Array.isArray(savedSearches) && savedSearches.length > 0
      ? `\n\nThe user has previously searched for: ${savedSearches.join(', ')}`
      : '';

    const systemPrompt = `You are BOSS Intel, a LinkedIn content intelligence tool by Cintrico. You help business professionals discover trending topics and emerging conversations on LinkedIn.`;

    const userPrompt = `The user just searched LinkedIn for "${topic}".${savedContext}

Generate topic suggestions they should explore next. Return ONLY a JSON object:
{
  "related": [
    { "topic": "Topic Name", "reason": "Why this is relevant (1 sentence)" }
  ],
  "contrarian": [
    { "topic": "Topic Name", "reason": "The alternative angle (1 sentence)" }
  ],
  "emerging": [
    { "topic": "Topic Name", "reason": "Why this is about to be big (1 sentence)" }
  ],
  "darkHorse": {
    "topic": "Topic Name",
    "reason": "Why this unexpected topic is about to explode (1-2 sentences)"
  }
}

Rules:
- "related": 5 topics closely related to "${topic}" that would yield valuable LinkedIn content
- "contrarian": 3 alternative/opposing angles or counterpoints to the mainstream narrative
- "emerging": 2 sub-topics that are just starting to gain traction but aren't mainstream yet
- "darkHorse": 1 unexpected topic from an adjacent field that's about to have a breakout moment
- All topics should be specific enough to return good LinkedIn search results
- Make reasons concise and insightful, not generic`;

    // ── Call AI via boss-proxy ────────────────────────────
    const aiRes = await fetch(SB_URL + '/functions/v1/boss-proxy', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + token,
      },
      body: JSON.stringify({
        provider: 'anthropic',
        app: 'intel',
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    const aiData = await aiRes.json();

    if (!aiRes.ok || aiData.error) {
      const msg = typeof aiData.error === 'string' ? aiData.error : JSON.stringify(aiData.error || aiData);
      return NextResponse.json({ error: msg }, { status: aiRes.status || 500 });
    }

    // ── Extract text ──────────────────────────────────────
    let text = '';
    if (aiData.content) {
      for (const block of aiData.content) {
        if (block.type === 'text') text += block.text;
      }
    }

    // ── Parse JSON ────────────────────────────────────────
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);

      // Flatten into a unified suggestions array for convenience
      const suggestions = [
        ...(parsed.related || []).map((s: any) => ({ ...s, type: 'related' as const })),
        ...(parsed.contrarian || []).map((s: any) => ({ ...s, type: 'contrarian' as const })),
        ...(parsed.emerging || []).map((s: any) => ({ ...s, type: 'emerging' as const })),
        ...(parsed.darkHorse ? [{ ...parsed.darkHorse, type: 'dark_horse' as const }] : []),
      ];

      const result = { suggestions, grouped: parsed };

      // Cache
      cache.set(cacheKey, { data: result, timestamp: Date.now() });
      if (cache.size > 50) {
        const now = Date.now();
        for (const [k, v] of cache) {
          if (now - v.timestamp > CACHE_TTL) cache.delete(k);
        }
      }

      return NextResponse.json(result);
    }

    return NextResponse.json({ suggestions: [], raw: text, error: 'Could not parse AI response' });
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Suggestion generation failed', detail: err.message },
      { status: 500 }
    );
  }
}
