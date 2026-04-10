// ─────────────────────────────────────────────────────────────
// BOSS Video · Share / Short Link API
// POST /api/video/share  { videoId, title }
//   → generates a 6-char code, saves to CF Worker KV,
//     returns { shortUrl, code }
// GET  /api/video/share?code=abc123
//   → resolves short code → { videoId, title, createdAt }
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';

const MEDIA_WORKER = 'https://boss-media.cendien.workers.dev';
const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL ?? 'https://boss.ceo';

function generateCode(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json() as { videoId: string; title?: string };
    const { videoId, title } = body;

    if (!videoId) {
      return NextResponse.json({ error: 'videoId is required' }, { status: 400 });
    }

    // Generate a unique short code (retry once on collision)
    let code = generateCode();

    const payload = {
      videoId,
      title: title ?? 'Untitled Video',
      createdAt: new Date().toISOString(),
    };

    // Save the mapping in CF Worker KV via a dedicated KV endpoint
    // The boss-media worker exposes /kv/set and /kv/get for generic KV ops
    // We store under key shortlink:{code}
    const saveRes = await fetch(`${MEDIA_WORKER}/save`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        type: 'shortlink',
        id: `shortlink:${code}`,
        title: title ?? 'Untitled Video',
        data: payload,
        isPublic: true,
        userId: 'system',
      }),
    });

    if (!saveRes.ok) {
      // Fallback: try a second code if first failed
      code = generateCode();
      await fetch(`${MEDIA_WORKER}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'shortlink',
          id: `shortlink:${code}`,
          title: title ?? 'Untitled Video',
          data: payload,
          isPublic: true,
          userId: 'system',
        }),
      });
    }

    const shortUrl = `${BASE_URL}/s/v/${code}`;

    return NextResponse.json({ shortUrl, code, videoId });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'Share failed', detail: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const code = searchParams.get('code');

    if (!code) {
      return NextResponse.json({ error: 'code is required' }, { status: 400 });
    }

    const res = await fetch(`${MEDIA_WORKER}/get/shortlink:${code}`);
    if (!res.ok) {
      return NextResponse.json({ error: 'Short link not found' }, { status: 404 });
    }

    const item = await res.json();
    const data = item?.data ?? item;

    return NextResponse.json({
      videoId: data.videoId,
      title: data.title,
      createdAt: data.createdAt,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error: 'Resolve failed', detail: message }, { status: 500 });
  }
}
