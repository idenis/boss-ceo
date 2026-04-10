import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

export async function POST(request: NextRequest) {
  // Auth check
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
    const { topic, posts, mode } = body;

    if (!topic || !posts || !Array.isArray(posts)) {
      return NextResponse.json({ error: 'Missing topic or posts' }, { status: 400 });
    }

    // Build the post summaries for analysis
    const postSummaries = posts
      .slice(0, 25) // Limit to 25 posts for token efficiency
      .map((p: any, i: number) => `[${i + 1}] Author: ${p.author} | Type: ${p.type} | Title: ${p.title}\nSnippet: ${p.snippet}`)
      .join('\n\n');

    let systemPrompt = '';
    let userPrompt = '';

    if (mode === 'competitive') {
      const { competitors } = body;
      systemPrompt = `You are BOSS Intel, a LinkedIn content intelligence tool by Cintrico. Analyze LinkedIn posts about "${topic}" with focus on competitive intelligence for these companies: ${competitors?.join(', ') || 'general market'}.`;
      userPrompt = `Analyze these LinkedIn posts about "${topic}" for competitive intelligence.

Posts:
${postSummaries}

Competitors to focus on: ${competitors?.join(', ') || 'Identify key players from the posts'}

Return ONLY a JSON object:
{
  "competitors": [
    {
      "company": "Company Name",
      "postCount": 0,
      "themes": ["theme1", "theme2"],
      "sentiment": "positive",
      "engagementAvg": 0,
      "summary": "Brief analysis of their positioning"
    }
  ],
  "marketOverview": "Overall market analysis paragraph",
  "opportunities": ["opportunity1", "opportunity2"],
  "threats": ["threat1", "threat2"]
}`;
    } else if (mode === 'leads') {
      systemPrompt = `You are BOSS Intel, a LinkedIn content intelligence tool by Cintrico. Extract potential leads and key people from LinkedIn content about "${topic}". CRITICAL RULES:
- Only include people whose REAL full name you can clearly identify from the post title, snippet, or author field.
- NEVER guess, fabricate, or reconstruct names from URL slugs, random characters, or partial data.
- If you cannot determine a real name, use the company name or role as the primary identifier instead (e.g., "VP of Sales at Acme Corp").
- The "name" field must contain a real human name or a descriptive label like "Senior Consultant at GTN" — NEVER random strings like "Wnwec" or "9bl9e".
- Focus on identifying companies and roles even when individual names are not available.`;
      userPrompt = `Extract potential leads from these LinkedIn posts about "${topic}".

Posts:
${postSummaries}

IMPORTANT: Only include leads where you can identify a REAL name or a clear role/company. Skip any entries where you would need to guess the name. It's better to have 2 real leads than 10 fake ones.

Return ONLY a JSON object:
{
  "leads": [
    {
      "name": "Real Full Name OR 'Role at Company' if name unknown",
      "role": "Their role/title",
      "company": "Company name",
      "relevanceScore": 85,
      "context": "Why they're relevant (1 sentence)",
      "linkedinUrl": "URL if available from the posts"
    }
  ],
  "totalIdentified": 0,
  "topCompanies": ["company1", "company2"],
  "recommendedOutreach": "Strategy for reaching these people"
}`;
    } else {
      // Default: full intelligence analysis
      systemPrompt = `You are BOSS Intel, a LinkedIn content intelligence tool by Cintrico. Provide a comprehensive analysis of LinkedIn content on the given topic.`;
      userPrompt = `Analyze these LinkedIn posts about "${topic}".

Posts:
${postSummaries}

Return ONLY a JSON object:
{
  "summary": "2-3 sentence overview of the LinkedIn conversation on this topic",
  "sentiment": { "positive": 45, "neutral": 35, "negative": 20 },
  "themes": [
    { "name": "theme name", "count": 5 }
  ],
  "topVoices": [
    { "name": "Person Name", "mentions": 3, "role": "Their likely role" }
  ],
  "trendingAngles": ["Specific sub-topic gaining traction 1", "Sub-topic 2"],
  "contentGaps": ["Topic NOT being covered that represents opportunity 1", "Gap 2"],
  "engagementStrategy": ["Recommendation 1 for posting about this topic", "Recommendation 2"],
  "bestTimes": ["Tuesday mornings", "Thursday afternoons"]
}

Be specific and actionable. Base analysis on the actual post data, not generic advice. All numbers in sentiment must add up to 100.`;
    }

    // Call AI via boss-proxy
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
        max_tokens: 3000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userPrompt }],
      }),
    });

    const aiData = await aiRes.json();

    if (!aiRes.ok || aiData.error) {
      const msg = typeof aiData.error === 'string' ? aiData.error : JSON.stringify(aiData.error || aiData);
      return NextResponse.json({ error: msg }, { status: aiRes.status || 500 });
    }

    // Extract text from response
    let text = '';
    if (aiData.content) {
      for (const block of aiData.content) {
        if (block.type === 'text') text += block.text;
      }
    }

    // Parse JSON from response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0]);
      return NextResponse.json({ analysis: parsed, mode: mode || 'intelligence' });
    }

    return NextResponse.json({ analysis: null, raw: text, error: 'Could not parse AI response' });
  } catch (err: any) {
    return NextResponse.json(
      { error: 'Analysis failed', detail: err.message },
      { status: 500 }
    );
  }
}
