// ─────────────────────────────────────────────────────────────
// BOSS Video · OG Image Generator
// GET /api/video/og-image?id={videoId}
// Returns an SVG thumbnail as image/svg+xml (works as og:image).
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';
import { generateThumbnail } from '@/lib/video/thumbnail';

const MEDIA_WORKER = 'https://boss-media.cendien.workers.dev';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');

  if (!id) {
    return new NextResponse('Missing id', { status: 400 });
  }

  try {
    const res = await fetch(`${MEDIA_WORKER}/get/${id}`, {
      next: { revalidate: 3600 },
    });

    if (!res.ok) {
      return fallbackSvg();
    }

    const video = await res.json();
    const composition = video?.data?.composition;

    if (!composition) {
      return fallbackSvg(video?.title);
    }

    const svg = generateThumbnail(composition, { width: 1280, height: 720 });

    return new NextResponse(svg, {
      status: 200,
      headers: {
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=3600, s-maxage=3600',
      },
    });
  } catch {
    return fallbackSvg();
  }
}

function fallbackSvg(title = 'BOSS Videos') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1280 720" width="1280" height="720">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0a0a0a"/>
      <stop offset="100%" stop-color="#111118"/>
    </linearGradient>
  </defs>
  <rect width="1280" height="720" fill="url(#bg)"/>
  <rect x="0" y="0" width="1280" height="4" fill="#6B5CE7" opacity="0.8"/>
  <circle cx="640" cy="320" r="56" fill="#6B5CE722" stroke="#6B5CE766" stroke-width="2"/>
  <path d="M616 294 L680 320 L616 346 Z" fill="#6B5CE7"/>
  <text x="640" y="420" font-family="-apple-system,BlinkMacSystemFont,'Inter',sans-serif"
    font-size="42" font-weight="700" fill="white" text-anchor="middle" letter-spacing="-0.02em">
    ${title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').slice(0, 50)}
  </text>
  <text x="640" y="464" font-family="-apple-system,BlinkMacSystemFont,'Inter',sans-serif"
    font-size="22" fill="rgba(255,255,255,0.4)" text-anchor="middle">
    BOSS Videos by Cintrico
  </text>
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      'Content-Type': 'image/svg+xml',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
