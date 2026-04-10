/**
 * @module lib/media/adapters/unsplash
 * @description Real-API adapter for Unsplash (photos only).
 *
 * Docs: https://unsplash.com/documentation
 * Auth: `Authorization: Client-ID {access_key}` header
 * Rate limit: 50/hour demo, 5000/hour production — we enforce an in-memory
 * limiter so we degrade gracefully.
 *
 * LICENSING: Unsplash REQUIRES a download-tracking ping whenever a user
 * actually uses a photo. We expose `trackDownload(downloadLocation)` which
 * callers must invoke when the asset is selected/downloaded. The original
 * `links.download_location` is stashed in `asset.raw.downloadLocation` so
 * consumers can fish it out.
 */

import type { StockAdapter, StockAsset, SearchOptions } from '../types';
import { deriveAspectRatio, inferMood, makeAssetId } from '../types';

const API_KEY = process.env.UNSPLASH_ACCESS_KEY;

/* ── Rate limiter (default to demo: 50 req/hour) ──────────────── */

const RATE_LIMIT = 50;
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
  if (o === 'square') return 'squarish';
  return undefined;
}

interface UnsplashUser {
  id: string;
  username: string;
  name: string;
  links: { html: string; self?: string; photos?: string };
}

interface UnsplashPhoto {
  id: string;
  created_at?: string;
  updated_at?: string;
  width: number;
  height: number;
  color?: string;
  blur_hash?: string;
  description?: string | null;
  alt_description?: string | null;
  urls: {
    raw: string;
    full: string;
    regular: string;
    small: string;
    thumb: string;
  };
  links: {
    self: string;
    html: string;
    download: string;
    download_location: string;
  };
  user: UnsplashUser;
  tags?: Array<{ type?: string; title: string }>;
}

interface UnsplashSearchResponse {
  total?: number;
  total_pages?: number;
  results?: UnsplashPhoto[];
}

function normalizePhoto(p: UnsplashPhoto): StockAsset {
  const tagList: string[] = Array.isArray(p.tags)
    ? p.tags.map((t) => t.title).filter(Boolean)
    : [];
  // Fall back to alt_description words as pseudo-tags so inferMood has something.
  const altWords = (p.alt_description || p.description || '')
    .split(/[\s,]+/)
    .filter((w) => w.length > 2);
  const moodInputs = [...tagList, ...altWords];

  return {
    id: makeAssetId('unsplash', p.id),
    source: 'unsplash',
    nativeId: p.id,
    type: 'photo',
    title: p.description || p.alt_description || `Unsplash photo ${p.id}`,
    description: p.alt_description || p.description || undefined,
    tags: tagList,
    width: p.width,
    height: p.height,
    aspectRatio: deriveAspectRatio(p.width, p.height),
    mood: inferMood(moodInputs),
    thumbnailUrl: p.urls.thumb,
    previewUrl: p.urls.regular,
    downloadUrl: p.urls.full,
    alternativeUrls: [
      { quality: 'raw', url: p.urls.raw, width: p.width, height: p.height },
      { quality: 'full', url: p.urls.full, width: p.width, height: p.height },
      { quality: 'regular', url: p.urls.regular, width: p.width, height: p.height },
      { quality: 'small', url: p.urls.small, width: p.width, height: p.height },
    ],
    attribution: {
      required: false,
      name: p.user?.name,
      url: p.user?.links?.html,
      licenseName: 'Unsplash License',
    },
    license: 'unsplash',
    sourceUrl: p.links?.html || `https://unsplash.com/photos/${p.id}`,
    colors: p.color ? [p.color] : undefined,
    raw: {
      downloadLocation: p.links?.download_location,
      unsplashPhoto: p as unknown as Record<string, unknown>,
    },
  };
}

/* ── Download tracking (licensing requirement) ────────────────── */

/**
 * Unsplash requires callers to ping the `download_location` URL whenever a
 * photo is actually downloaded or used by an end user. This is part of the
 * API Terms and keeps our app in good standing.
 *
 * Pass in the `downloadLocation` value from `asset.raw.downloadLocation`.
 * Returns true on success, false on any failure (including no API key).
 */
export async function trackDownload(downloadLocation: string): Promise<boolean> {
  if (!API_KEY) {
    console.warn('[unsplash] trackDownload called without UNSPLASH_ACCESS_KEY');
    return false;
  }
  if (!downloadLocation) return false;
  try {
    // download_location already contains the photo id; we append the client_id.
    const sep = downloadLocation.includes('?') ? '&' : '?';
    const url = `${downloadLocation}${sep}client_id=${encodeURIComponent(API_KEY)}`;
    const res = await fetch(url, {
      method: 'GET', // Unsplash docs specify GET on the trigger endpoint.
      headers: { 'Accept-Version': 'v1' },
    });
    if (!res.ok) {
      console.warn(`[unsplash] trackDownload failed: ${res.status} ${res.statusText}`);
      return false;
    }
    return true;
  } catch (err) {
    console.warn('[unsplash] trackDownload threw:', err);
    return false;
  }
}

/* ── Search implementation ────────────────────────────────────── */

async function searchPhotos(opts: SearchOptions): Promise<StockAsset[]> {
  try {
    const params = new URLSearchParams();
    params.set('query', opts.query);
    const perPage = Math.min(Math.max(opts.perSourceLimit ?? 20, 1), 30);
    params.set('per_page', String(perPage));
    if (opts.offset !== undefined) {
      params.set('page', String(Math.floor(opts.offset / perPage) + 1));
    }
    const orientation = mapOrientation(opts.orientation);
    if (orientation) params.set('orientation', orientation);
    if (opts.color) params.set('color', opts.color);
    if (opts.sort === 'latest') params.set('order_by', 'latest');
    else if (opts.sort === 'relevance') params.set('order_by', 'relevant');

    const res = await fetch(`https://api.unsplash.com/search/photos?${params.toString()}`, {
      headers: {
        Authorization: `Client-ID ${API_KEY as string}`,
        'Accept-Version': 'v1',
      },
    });
    if (!res.ok) {
      console.warn(`[unsplash] search failed: ${res.status} ${res.statusText}`);
      return [];
    }
    const data = (await res.json()) as UnsplashSearchResponse;
    return (data.results ?? []).map(normalizePhoto);
  } catch (err) {
    console.warn('[unsplash] search threw:', err);
    return [];
  }
}

/* ── Adapter ──────────────────────────────────────────────────── */

const adapter: StockAdapter = {
  source: 'unsplash',
  types: ['photo'],
  requiresApiKey: true,
  isConfigured: () => !!API_KEY,
  async search(opts) {
    if (!API_KEY) return [];
    if (!checkRateLimit()) {
      console.warn('[unsplash] rate limit exceeded — returning empty results');
      return [];
    }
    // Unsplash is photos-only — skip if caller explicitly excluded photos.
    if (opts.types && !opts.types.includes('photo')) return [];
    return searchPhotos(opts);
  },
};

export default adapter;
