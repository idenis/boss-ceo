import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

/**
 * POST /api/share — Generate a short share link
 * Body: { captureId, expiry: '1h' | '24h' | '7d' | '30d' | 'never' }
 * Returns: { shortCode, shortUrl }
 */
export async function POST(request: NextRequest) {
  const { captureId, expiry } = await request.json();
  if (!captureId) return NextResponse.json({ error: 'captureId required' }, { status: 400 });

  // Generate 6-char short code
  const shortCode = captureId.slice(0, 6) + Math.random().toString(36).slice(2, 5);

  const sb = createClient(SB_URL, SB_ANON);

  // Works for any boss_projects item (capture, prompts, etc.)
  const expiryMap: Record<string, number | null> = {
    '1h': 3600000, '24h': 86400000, '7d': 604800000, '30d': 2592000000, 'never': null,
  };
  const ms = expiryMap[expiry || '7d'];
  const shareExpiry = ms ? new Date(Date.now() + ms).toISOString() : null;

  const { data: item } = await sb.from('boss_projects').select('content, app').eq('id', captureId).single();
  if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  await sb.from('boss_projects').update({
    content: { ...item.content, shortCode, shareExpiry },
    updated_at: new Date().toISOString(),
  }).eq('id', captureId);

  const origin = request.headers.get('origin') || 'https://boss.ceo';
  const shortUrl = `${origin}/s/${shortCode}`;

  return NextResponse.json({ shortCode, shortUrl, shareExpiry });
}
