/**
 * @module lib/media/adapters/pixabay
 * @description Real-API adapter for Pixabay (photos + videos).
 *
 * Docs: https://pixabay.com/api/docs/
 * Auth: API key in query string (`key=...`)
 * Rate limit: 100 req/min on the free tier — we enforce a simple in-memory
 * limiter and return empty results if we would exceed it.
 */

import type { StockAdapter, StockAsset, SearchOptions } from '../types';
import { deriveAspectRatio, inferMood, makeAssetId } from '../types';

const API_KEY = process.env.PIXABAY_API_KEY;

/* ── Rate limiter (100 req/min) ───────────────────────────────── */

const RATE_LIMIT = 100;
const RATE_WINDOW_MS = 60 * 1000;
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
  if (o === 'landscape') return 'horizontal';
  if (o === 'portrait') return 'vertical';
  // Pixabay has no "square" — fall back to "all"
  if (o === 'square') return 'all';
  return undefined;
}

interface PixabayPhoto {
  id: number;
  pageURL: string;
  type: string;
  tags: string;
  previewURL: string;
  previewWidth: number;
  previewHeight: number;
  webformatURL: string;
  webformatWidth: number;
  webformatHeight: number;
  largeImageURL: string;
  imageWidth: number;
  imageHeight: number;
  imageSize: number;
  views: number;
  downloads: number;
  likes: number;
  user_id: number;
  user: string;
  userImageURL: string;
}

interface PixabayPhotosResponse {
  total?: number;
  totalHits?: number;
  hits?: PixabayPhoto[];
}

interface PixabayVideoFile {
  url: string;
  width: number;
  height: number;
  size: number;
  thumbnail?: string;
}

interface PixabayVideo {
  id: number;
  pageURL: string;
  type: string;
  tags: string;
  duration: number;
  picture_id?: string;
  videos: {
    large?: PixabayVideoFile;
    medium?: PixabayVideoFile;
    small?: PixabayVideoFile;
    tiny?: PixabayVideoFile;
  };
  views: number;
  downloads: number;
  likes: number;
  user_id: number;
  user: string;
  userImageURL: string;
}

interface PixabayVideosResponse {
  total?: number;
  totalHits?: number;
  hits?: PixabayVideo[];
}

function splitTags(s: string | undefined): string[] {
  if (!s) return [];
  return s
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
}

function userUrl(user: string, userId: number): string {
  const slug = encodeURIComponent(user);
  return `https://pixabay.com/users/${slug}-${userId}/`;
}

function normalizePhoto(p: PixabayPhoto): StockAsset {
  const tags = splitTags(p.tags);
  return {
    id: makeAssetId('pixabay', p.id),
    source: 'pixabay',
    nativeId: String(p.id),
    type: 'photo',
    title: tags[0] ? `${tags[0]} — Pixabay` : `Pixabay photo ${p.id}`,
    description: p.tags,
    tags,
    width: p.imageWidth,
    height: p.imageHeight,
    aspectRatio: deriveAspectRatio(p.imageWidth, p.imageHeight),
    mood: inferMood(tags),
    thumbnailUrl: p.previewURL,
    previewUrl: p.webformatURL,
    downloadUrl: p.largeImageURL,
    alternativeUrls: [
      { quality: 'large', url: p.largeImageURL, width: p.imageWidth, height: p.imageHeight },
      { quality: 'web', url: p.webformatURL, width: p.webformatWidth, height: p.webformatHeight },
      { quality: 'preview', url: p.previewURL, width: p.previewWidth, height: p.previewHeight },
    ],
    attribution: {
      required: false,
      name: p.user,
      url: userUrl(p.user, p.user_id),
      licenseName: 'Pixabay Content License',
    },
    license: 'pixabay',
    sourceUrl: p.pageURL,
    raw: { pixabayPhoto: p as unknown as Record<string, unknown> },
  };
}

/**
 * Pixabay returns a `videos` object keyed by size. The documented keys are
 * `large`, `medium`, `small`, `tiny`. We prefer large → medium → small → tiny.
 * Thumbnail is built from `picture_id` via the Vimeo CDN URL.
 */
function normalizeVideo(v: PixabayVideo): StockAsset | null {
  const preferred: Array<keyof PixabayVideo['videos']> = ['large', 'medium', 'small', 'tiny'];
  let chosen: PixabayVideoFile | undefined;
  let chosenQuality = '';
  for (const key of preferred) {
    const f = v.videos?.[key];
    // Pixabay sometimes returns zero-sized stub entries — guard for that.
    if (f && f.url && (f.width > 0 || f.height > 0)) {
      chosen = f;
      chosenQuality = key;
      break;
    }
  }
  if (!chosen) return null;

  const tags = splitTags(v.tags);
  const thumbnail =
    v.picture_id ? `https://i.vimeocdn.com/video/${v.picture_id}_295x166.jpg` : chosen.thumbnail || '';

  const altUrls: StockAsset['alternativeUrls'] = [];
  for (const key of preferred) {
    const f = v.videos?.[key];
    if (f && f.url) {
      altUrls.push({ quality: key, url: f.url, width: f.width, height: f.height });
    }
  }

  return {
    id: makeAssetId('pixabay', v.id),
    source: 'pixabay',
    nativeId: String(v.id),
    type: 'video',
    title: tags[0] ? `${tags[0]} — Pixabay` : `Pixabay video ${v.id}`,
    description: v.tags,
    tags,
    durationSec: v.duration,
    width: chosen.width,
    height: chosen.height,
    aspectRatio: deriveAspectRatio(chosen.width, chosen.height),
    mood: inferMood(tags),
    thumbnailUrl: thumbnail,
    previewUrl: thumbnail,
    downloadUrl: chosen.url,
    alternativeUrls: altUrls,
    attribution: {
      required: false,
      name: v.user,
      url: userUrl(v.user, v.user_id),
      licenseName: 'Pixabay Content License',
    },
    license: 'pixabay',
    sourceUrl: v.pageURL,
    raw: { pixabayVideo: v as unknown as Record<string, unknown>, chosenQuality },
  };
}

/* ── Search implementations ───────────────────────────────────── */

async function searchPhotos(opts: SearchOptions): Promise<StockAsset[]> {
  try {
    const params = new URLSearchParams();
    params.set('key', API_KEY as string);
    params.set('q', opts.query);
    params.set('image_type', 'photo');
    params.set('per_page', String(Math.min(Math.max(opts.perSourceLimit ?? 20, 3), 200)));
    if (opts.offset !== undefined) {
      const perPage = Math.min(Math.max(opts.perSourceLimit ?? 20, 3), 200);
      params.set('page', String(Math.floor(opts.offset / perPage) + 1));
    }
    const orientation = mapOrientation(opts.orientation);
    if (orientation) params.set('orientation', orientation);
    if (opts.minWidth) params.set('min_width', String(opts.minWidth));
    if (opts.sort === 'latest') params.set('order', 'latest');
    else if (opts.sort === 'popular') params.set('order', 'popular');

    const res = await fetch(`https://pixabay.com/api/?${params.toString()}`);
    if (!res.ok) {
      console.warn(`[pixabay] photo search failed: ${res.status} ${res.statusText}`);
      return [];
    }
    const data = (await res.json()) as PixabayPhotosResponse;
    return (data.hits ?? []).map(normalizePhoto);
  } catch (err) {
    console.warn('[pixabay] photo search threw:', err);
    return [];
  }
}

async function searchVideos(opts: SearchOptions): Promise<StockAsset[]> {
  try {
    const params = new URLSearchParams();
    params.set('key', API_KEY as string);
    params.set('q', opts.query);
    params.set('per_page', String(Math.min(Math.max(opts.perSourceLimit ?? 20, 3), 200)));
    if (opts.offset !== undefined) {
      const perPage = Math.min(Math.max(opts.perSourceLimit ?? 20, 3), 200);
      params.set('page', String(Math.floor(opts.offset / perPage) + 1));
    }
    if (opts.minWidth) params.set('min_width', String(opts.minWidth));
    if (opts.sort === 'latest') params.set('order', 'latest');
    else if (opts.sort === 'popular') params.set('order', 'popular');

    const res = await fetch(`https://pixabay.com/api/videos/?${params.toString()}`);
    if (!res.ok) {
      console.warn(`[pixabay] video search failed: ${res.status} ${res.statusText}`);
      return [];
    }
    const data = (await res.json()) as PixabayVideosResponse;
    const assets: StockAsset[] = [];
    for (const v of data.hits ?? []) {
      const a = normalizeVideo(v);
      if (!a) continue;
      if (opts.minDurationSec !== undefined && (a.durationSec ?? 0) < opts.minDurationSec) continue;
      if (opts.maxDurationSec !== undefined && (a.durationSec ?? 0) > opts.maxDurationSec) continue;
      assets.push(a);
    }
    return assets;
  } catch (err) {
    console.warn('[pixabay] video search threw:', err);
    return [];
  }
}

/* ── Adapter ──────────────────────────────────────────────────── */

const adapter: StockAdapter = {
  source: 'pixabay',
  types: ['video', 'photo'],
  requiresApiKey: true,
  isConfigured: () => !!API_KEY,
  async search(opts) {
    if (!API_KEY) return [];
    if (!checkRateLimit()) {
      console.warn('[pixabay] rate limit exceeded — returning empty results');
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
