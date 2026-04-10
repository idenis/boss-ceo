// ─────────────────────────────────────────────────────────────
// BOSS Video · Stock Media Search API
// GET /api/video/media?q=keyword&type=image|video&per_page=12
// Searches Pexels + Pixabay and merges results.
// ─────────────────────────────────────────────────────────────
import { NextRequest, NextResponse } from 'next/server';

const PEXELS_KEY = process.env.PEXELS_API_KEY || '';
const PIXABAY_KEY = process.env.PIXABAY_API_KEY || '';

export interface StockImage {
  url: string;
  thumb: string;
  photographer: string;
  source: 'pexels' | 'pixabay';
  sourceUrl: string;
  width?: number;
  height?: number;
}

export interface StockVideo {
  url: string;
  thumb: string;
  duration: number;
  source: 'pexels' | 'pixabay';
  sourceUrl: string;
  width?: number;
  height?: number;
}

export interface MediaSearchResult {
  images: StockImage[];
  videos: StockVideo[];
}

// ── Pexels ────────────────────────────────────────────────────

async function searchPexelsImages(q: string, perPage: number): Promise<StockImage[]> {
  try {
    const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=${perPage}&orientation=landscape`;
    const res = await fetch(url, { headers: { Authorization: PEXELS_KEY }, next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.photos ?? []).map((p: Record<string, unknown>) => ({
      url: (p.src as Record<string, string>)?.large ?? (p.src as Record<string, string>)?.original ?? '',
      thumb: (p.src as Record<string, string>)?.small ?? '',
      photographer: (p.photographer as string) ?? 'Pexels',
      source: 'pexels' as const,
      sourceUrl: (p.url as string) ?? 'https://pexels.com',
      width: p.width as number,
      height: p.height as number,
    }));
  } catch {
    return [];
  }
}

async function searchPexelsVideos(q: string, perPage: number): Promise<StockVideo[]> {
  try {
    const url = `https://api.pexels.com/videos/search?query=${encodeURIComponent(q)}&per_page=${perPage}&orientation=landscape`;
    const res = await fetch(url, { headers: { Authorization: PEXELS_KEY }, next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.videos ?? []).map((v: Record<string, unknown>) => {
      const files = (v.video_files as Array<Record<string, unknown>>) ?? [];
      // Prefer HD file, fallback to first
      const file = files.find((f) => (f.quality as string) === 'hd') ?? files[0];
      const pictures = (v.video_pictures as Array<Record<string, unknown>>) ?? [];
      return {
        url: (file?.link as string) ?? '',
        thumb: (pictures[0]?.picture as string) ?? '',
        duration: (v.duration as number) ?? 0,
        source: 'pexels' as const,
        sourceUrl: (v.url as string) ?? 'https://pexels.com',
        width: (file?.width as number) ?? 1920,
        height: (file?.height as number) ?? 1080,
      };
    });
  } catch {
    return [];
  }
}

// ── Pixabay ───────────────────────────────────────────────────

async function searchPixabayImages(q: string, perPage: number): Promise<StockImage[]> {
  try {
    const url = `https://pixabay.com/api/?key=${PIXABAY_KEY}&q=${encodeURIComponent(q)}&per_page=${perPage}&image_type=photo&orientation=horizontal&safesearch=true`;
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.hits ?? []).map((h: Record<string, unknown>) => ({
      url: (h.largeImageURL as string) ?? (h.webformatURL as string) ?? '',
      thumb: (h.previewURL as string) ?? '',
      photographer: (h.user as string) ?? 'Pixabay',
      source: 'pixabay' as const,
      sourceUrl: (h.pageURL as string) ?? 'https://pixabay.com',
      width: h.imageWidth as number,
      height: h.imageHeight as number,
    }));
  } catch {
    return [];
  }
}

async function searchPixabayVideos(q: string, perPage: number): Promise<StockVideo[]> {
  try {
    const url = `https://pixabay.com/api/videos/?key=${PIXABAY_KEY}&q=${encodeURIComponent(q)}&per_page=${perPage}`;
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return [];
    const data = await res.json();
    return (data.hits ?? []).map((h: Record<string, unknown>) => {
      const videos = (h.videos as Record<string, Record<string, unknown>>) ?? {};
      // Prefer medium quality
      const vid = videos.medium ?? videos.small ?? videos.large ?? {};
      return {
        url: (vid.url as string) ?? '',
        thumb: (h.picture_id as string)
          ? `https://i.vimeocdn.com/video/${h.picture_id}_640x360.jpg`
          : '',
        duration: (h.duration as number) ?? 0,
        source: 'pixabay' as const,
        sourceUrl: (h.pageURL as string) ?? 'https://pixabay.com',
        width: (vid.width as number) ?? 1280,
        height: (vid.height as number) ?? 720,
      };
    });
  } catch {
    return [];
  }
}

// ── Unsplash (free, no API key needed for source URLs) ───────

// ── Picsum (free, no API key, random quality photos) ─────────
async function searchPicsum(q: string, perPage: number): Promise<StockImage[]> {
  try {
    const res = await fetch(`https://picsum.photos/v2/list?page=${Math.floor(Math.random() * 20) + 1}&limit=${perPage}`);
    if (!res.ok) return [];
    const data = await res.json();
    return (data as any[]).map((p) => ({
      url: `https://picsum.photos/id/${p.id}/1280/720`,
      thumb: `https://picsum.photos/id/${p.id}/400/300`,
      photographer: p.author || 'Picsum',
      source: 'pexels' as const,
      sourceUrl: p.url || 'https://picsum.photos',
      width: 1280,
      height: 720,
    }));
  } catch { return []; }
}

// ── Route Handler ─────────────────────────────────────────────

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q')?.trim() ?? '';
  const type = searchParams.get('type') ?? 'image';
  const perPage = Math.min(parseInt(searchParams.get('per_page') ?? '12', 10), 20);

  if (!q) {
    return NextResponse.json({ error: 'q is required' }, { status: 400 });
  }

  const half = Math.ceil(perPage / 2);

  if (type === 'video') {
    const results: StockVideo[] = [];
    // Only search if we have API keys
    if (PEXELS_KEY) {
      const pexels = await searchPexelsVideos(q, half);
      results.push(...pexels);
    }
    if (PIXABAY_KEY) {
      const pixabay = await searchPixabayVideos(q, half);
      results.push(...pixabay);
    }
    // Videos require API keys — return empty with message if none
    if (results.length === 0) {
      return NextResponse.json({
        images: [],
        videos: [],
        message: 'Add PEXELS_API_KEY or PIXABAY_API_KEY in Settings for stock videos. Free at pexels.com/api',
      });
    }
    return NextResponse.json({ images: [], videos: results.slice(0, perPage) });
  } else {
    const images: StockImage[] = [];

    // Try Pexels + Pixabay first (if keys exist)
    if (PEXELS_KEY) {
      const pexels = await searchPexelsImages(q, half);
      images.push(...pexels);
    }
    if (PIXABAY_KEY) {
      const pixabay = await searchPixabayImages(q, half);
      images.push(...pixabay);
    }

    // Fallback to Picsum (no API key needed, random quality photos)
    if (images.length === 0) {
      const picsum = await searchPicsum(q, perPage);
      images.push(...picsum);
    }

    return NextResponse.json({ images: images.slice(0, perPage), videos: [] });
  }
}
