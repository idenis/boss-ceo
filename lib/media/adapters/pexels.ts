/**
 * @module lib/media/adapters/pexels
 * @description Real-API adapter for Pexels (photos + videos).
 *
 * Docs: https://www.pexels.com/api/documentation/
 * Auth: `Authorization: {api_key}` header
 * Rate limit: 200 req/hour on the free tier — we enforce a simple in-memory
 * limiter so we degrade gracefully to empty results instead of 429-ing.
 */

import type { StockAdapter, StockAsset, SearchOptions } from '../types';
import { deriveAspectRatio, inferMood, makeAssetId } from '../types';

const API_KEY = process.env.PEXELS_API_KEY;

/* ── Rate limiter (200 req/hour) ──────────────────────────────── */

const RATE_LIMIT = 200;
const RATE_WINDOW_MS = 60 * 60 * 1000;
let callCount = 0;
let windowStart = Date.now();

function checkRateLimit(): boolean {
  const now = Date.now();
  if (now - windowStart > RATE_WINDOW_MS) {
    windowStart = now;
    callCount = 0;
  }
  if (callCount >= RATE_LIMIT) return false;
  callCount += 1;
  return true;
}

/* ── Helpers ──────────────────────────────────────────────────── */

function mapOrientation(o?: SearchOptions['orientation']): string | undefined {
  if (!o) return undefined;
  if (o === 'landscape') return 'landscape';
  if (o === 'portrait') return 'portrait';
  if (o === 'square') return 'square';
  return undefined;
}

interface PexelsPhotoSrc {
  original: string;
  large2x: string;
  large: string;
  medium: string;
  small: string;
  portrait: string;
  landscape: string;
  tiny: string;
}

interface PexelsPhoto {
  id: number;
  width: number;
  height: number;
  url: string;
  photographer: string;
  photographer_url: string;
  photographer_id: number;
  avg_color: string;
  src: PexelsPhotoSrc;
  alt: string;
}

interface PexelsVideoFile {
  id: number;
  quality: string; // "hd" | "sd" | "hls" | etc.
  file_type: string;
  width: number;
  height: number;
  fps?: number;
  link: string;
  size?: number;
}

interface PexelsVideoPicture {
  id: number;
  picture: string;
  nr: number;
}

interface PexelsVideo {
  id: number;
  width: number;
  height: number;
  url: string;
  image: string;
  duration: number;
  user: { id: number; name: string; url: string };
  video_files: PexelsVideoFile[];
  video_pictures: PexelsVideoPicture[];
  tags?: string[];
}

interface PexelsPhotosResponse {
  photos?: PexelsPhoto[];
  total_results?: number;
}

interface PexelsVideosResponse {
  videos?: PexelsVideo[];
  total_results?: number;
}

/**
 * Pick the "best" video_files entry: highest resolution up to 1080p,
 * preferring mp4. Pexels doesn't expose bitrate directly, so we use
 * width * height as a proxy (and file size when available as tiebreaker).
 */
function pickBestVideoFile(files: PexelsVideoFile[]): PexelsVideoFile | undefined {
  if (!files || files.length === 0) return undefined;
  const usable = files.filter(
    (f) =>
      f.file_type?.startsWith('video/') &&
      f.width > 0 &&
      f.height > 0 &&
      f.height <= 1080,
  );
  const pool = usable.length > 0 ? usable : files.filter((f) => f.file_type?.startsWith('video/'));
  if (pool.length === 0) return files[0];
  return pool.slice().sort((a, b) => {
    const aPixels = a.width * a.height;
    const bPixels = b.width * b.height;
    if (bPixels !== aPixels) return bPixels - aPixels;
    return (b.size ?? 0) - (a.size ?? 0);
  })[0];
}

function normalizePhoto(p: PexelsPhoto): StockAsset {
  const tags: string[] = p.alt ? p.alt.split(/[\s,]+/).filter(Boolean) : [];
  return {
    id: makeAssetId('pexels', p.id),
    source: 'pexels',
    nativeId: String(p.id),
    type: 'photo',
    title: p.alt || `Pexels photo ${p.id}`,
    description: p.alt,
    tags,
    width: p.width,
    height: p.height,
    aspectRatio: deriveAspectRatio(p.width, p.height),
    mood: inferMood(tags),
    thumbnailUrl: p.src.tiny,
    previewUrl: p.src.large2x,
    downloadUrl: p.src.original,
    alternativeUrls: [
      { quality: 'large2x', url: p.src.large2x, width: p.width, height: p.height },
      { quality: 'large', url: p.src.large, width: p.width, height: p.height },
      { quality: 'medium', url: p.src.medium, width: p.width, height: p.height },
      { quality: 'small', url: p.src.small, width: p.width, height: p.height },
    ],
    attribution: {
      required: false,
      name: p.photographer,
      url: p.photographer_url,
      licenseName: 'Pexels License',
    },
    license: 'pexels',
    sourceUrl: p.url || `https://www.pexels.com/photo/${p.id}/`,
    colors: p.avg_color ? [p.avg_color] : undefined,
    raw: { pexelsPhoto: p as unknown as Record<string, unknown> },
  };
}

function normalizeVideo(v: PexelsVideo): StockAsset | null {
  const file = pickBestVideoFile(v.video_files);
  if (!file) return null;
  const tags = Array.isArray(v.tags) ? v.tags : [];
  const width = file.width || v.width;
  const height = file.height || v.height;
  return {
    id: makeAssetId('pexels', v.id),
    source: 'pexels',
    nativeId: String(v.id),
    type: 'video',
    title: `Pexels video ${v.id}`,
    tags,
    durationSec: v.duration,
    width,
    height,
    aspectRatio: deriveAspectRatio(width, height),
    mood: inferMood(tags),
    thumbnailUrl: v.video_pictures?.[0]?.picture || v.image,
    previewUrl: v.image,
    downloadUrl: file.link,
    alternativeUrls: v.video_files
      .filter((f) => f.file_type?.startsWith('video/'))
      .map((f) => ({
        quality: f.quality || 'unknown',
        url: f.link,
        width: f.width,
        height: f.height,
      })),
    attribution: {
      required: false,
      name: v.user?.name,
      url: v.user?.url,
      licenseName: 'Pexels License',
    },
    license: 'pexels',
    sourceUrl: v.url || `https://www.pexels.com/video/${v.id}/`,
    raw: { pexelsVideo: v as unknown as Record<string, unknown> },
  };
}

/* ── Search implementations ───────────────────────────────────── */

async function searchPhotos(opts: SearchOptions): Promise<StockAsset[]> {
  try {
    const params = new URLSearchParams();
    params.set('query', opts.query);
    params.set('per_page', String(Math.min(opts.perSourceLimit ?? 20, 80)));
    if (opts.offset !== undefined) {
      const perPage = Math.min(opts.perSourceLimit ?? 20, 80);
      params.set('page', String(Math.floor(opts.offset / perPage) + 1));
    }
    const orientation = mapOrientation(opts.orientation);
    if (orientation) params.set('orientation', orientation);
    if (opts.minWidth) params.set('size', 'large');
    if (opts.color) params.set('color', opts.color);

    const res = await fetch(`https://api.pexels.com/v1/search?${params.toString()}`, {
      headers: { Authorization: API_KEY as string },
    });
    if (!res.ok) {
      console.warn(`[pexels] photo search failed: ${res.status} ${res.statusText}`);
      return [];
    }
    const data = (await res.json()) as PexelsPhotosResponse;
    return (data.photos ?? []).map(normalizePhoto);
  } catch (err) {
    console.warn('[pexels] photo search threw:', err);
    return [];
  }
}

async function searchVideos(opts: SearchOptions): Promise<StockAsset[]> {
  try {
    const params = new URLSearchParams();
    params.set('query', opts.query);
    params.set('per_page', String(Math.min(opts.perSourceLimit ?? 20, 80)));
    if (opts.offset !== undefined) {
      const perPage = Math.min(opts.perSourceLimit ?? 20, 80);
      params.set('page', String(Math.floor(opts.offset / perPage) + 1));
    }
    const orientation = mapOrientation(opts.orientation);
    if (orientation) params.set('orientation', orientation);
    if (opts.minWidth) params.set('size', 'large');

    const res = await fetch(`https://api.pexels.com/videos/search?${params.toString()}`, {
      headers: { Authorization: API_KEY as string },
    });
    if (!res.ok) {
      console.warn(`[pexels] video search failed: ${res.status} ${res.statusText}`);
      return [];
    }
    const data = (await res.json()) as PexelsVideosResponse;
    const assets: StockAsset[] = [];
    for (const v of data.videos ?? []) {
      const a = normalizeVideo(v);
      if (!a) continue;
      if (opts.minDurationSec !== undefined && (a.durationSec ?? 0) < opts.minDurationSec) continue;
      if (opts.maxDurationSec !== undefined && (a.durationSec ?? 0) > opts.maxDurationSec) continue;
      assets.push(a);
    }
    return assets;
  } catch (err) {
    console.warn('[pexels] video search threw:', err);
    return [];
  }
}

/* ── Adapter ──────────────────────────────────────────────────── */

const adapter: StockAdapter = {
  source: 'pexels',
  types: ['video', 'photo'],
  requiresApiKey: true,
  isConfigured: () => !!API_KEY,
  async search(opts) {
    if (!API_KEY) return [];
    if (!checkRateLimit()) {
      console.warn('[pexels] rate limit exceeded — returning empty results');
      return [];
    }
    const wantPhoto = !opts.types || opts.types.includes('photo');
    const wantVideo = !opts.types || opts.types.includes('video');
    const [photos, videos] = await Promise.all([
      wantPhoto ? searchPhotos(opts) : Promise.resolve([]),
      wantVideo ? searchVideos(opts) : Promise.resolve([]),
    ]);
    return [...photos, ...videos];
  },
};

export default adapter;
