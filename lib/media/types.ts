/**
 * @module lib/media/types
 * @description Shared types for the BOSS stock media library.
 *
 * One unified interface across every source (Pexels, Pixabay, Unsplash,
 * Mixkit, Coverr, StockSnap, Reshot, Freepik) so BOSS Video, BOSS Social,
 * and Web Studio can all search a single catalog regardless of where the
 * content actually lives.
 */

/* ── Sources ──────────────────────────────────────────────────── */

export type StockSource =
  | 'pexels'       // Real API — photos + videos
  | 'pixabay'      // Real API — photos + videos
  | 'unsplash'     // Real API — photos only
  | 'mixkit'       // Curated catalog — videos
  | 'coverr'       // Curated catalog — videos
  | 'stocksnap'    // Curated catalog — photos
  | 'reshot'       // Curated catalog — photos
  | 'freepik';     // Curated catalog — mixed (photos, illustrations, vectors)

export type StockMediaType = 'video' | 'photo' | 'illustration' | 'vector';

export type AspectRatio = '16:9' | '9:16' | '1:1' | '4:5' | '4:3' | '3:2' | '2:3' | '21:9' | 'other';

export type ContentMood =
  | 'dark'
  | 'bright'
  | 'abstract'
  | 'nature'
  | 'tech'
  | 'urban'
  | 'lifestyle'
  | 'corporate'
  | 'cinematic'
  | 'minimal'
  | 'vibrant'
  | 'moody';

/* ── Core Asset ───────────────────────────────────────────────── */

/**
 * Unified shape for any media asset returned from any source.
 * Adapters normalize their responses into this shape so callers
 * never have to care which source a result came from.
 */
export interface StockAsset {
  /** Globally unique id: `${source}:${nativeId}` */
  id: string;
  /** Where this asset came from */
  source: StockSource;
  /** Native id from the source API or catalog */
  nativeId: string;
  /** Media type */
  type: StockMediaType;
  /** Human-readable title */
  title: string;
  /** Description or alt text */
  description?: string;
  /** Tags for filtering/search */
  tags: string[];
  /** Duration in seconds — videos only */
  durationSec?: number;
  /** Pixel dimensions of the master asset */
  width: number;
  height: number;
  /** Derived aspect ratio */
  aspectRatio: AspectRatio;
  /** Inferred or tagged mood */
  mood?: ContentMood[];
  /** Thumbnail URL (small, for grids/previews) */
  thumbnailUrl: string;
  /** Low-res preview URL (for previews, hover-play on videos) */
  previewUrl?: string;
  /** Full-resolution / highest-quality download URL */
  downloadUrl: string;
  /** Alternative download URLs at different resolutions */
  alternativeUrls?: Array<{ quality: string; url: string; width: number; height: number }>;
  /** Attribution info — null if CC0 or no attribution required */
  attribution: {
    required: boolean;
    name?: string;
    url?: string;
    licenseName?: string;
  };
  /** License identifier */
  license: 'cc0' | 'pexels' | 'pixabay' | 'unsplash' | 'free-commercial' | 'attribution-required';
  /** Link back to the source page */
  sourceUrl?: string;
  /** Color palette extracted from the image (hex) — not available for videos */
  colors?: string[];
  /** Raw metadata from the source (for debugging/advanced use) */
  raw?: Record<string, unknown>;
}

/* ── Search ───────────────────────────────────────────────────── */

export interface SearchOptions {
  /** Free-text search query */
  query: string;
  /** Restrict to specific media types (default: both) */
  types?: StockMediaType[];
  /** Restrict to specific sources (default: all) */
  sources?: StockSource[];
  /** Filter by aspect ratio */
  aspectRatio?: AspectRatio;
  /** Filter by mood */
  mood?: ContentMood;
  /** Minimum duration for videos (seconds) */
  minDurationSec?: number;
  /** Maximum duration for videos (seconds) */
  maxDurationSec?: number;
  /** Minimum width in pixels */
  minWidth?: number;
  /** Orientation filter: landscape, portrait, square */
  orientation?: 'landscape' | 'portrait' | 'square';
  /** Color filter (hex) — for photo search */
  color?: string;
  /** Max results per source before merging */
  perSourceLimit?: number;
  /** Max results in the final merged list */
  limit?: number;
  /** Pagination offset */
  offset?: number;
  /** Sort order */
  sort?: 'relevance' | 'popular' | 'latest';
}

export interface SearchResult {
  /** Merged, ranked results across all sources */
  assets: StockAsset[];
  /** Total available (may be approximate) */
  total: number;
  /** Per-source counts for debugging / UI breakdown */
  bySource: Partial<Record<StockSource, number>>;
  /** Any source errors (partial failures don't kill the whole search) */
  errors: Array<{ source: StockSource; message: string }>;
  /** Query echoed back */
  query: string;
  /** How long the search took */
  durationMs: number;
}

/* ── Adapter Contract ─────────────────────────────────────────── */

/**
 * Every stock source implements this contract.
 * The dispatcher in stock-media.ts fans out a SearchOptions to every
 * registered adapter in parallel, merges results, and returns.
 */
export interface StockAdapter {
  /** Source identifier */
  readonly source: StockSource;
  /** What media types this adapter provides */
  readonly types: StockMediaType[];
  /** Whether this adapter needs an API key to function */
  readonly requiresApiKey: boolean;
  /** Whether this adapter is currently configured / ready */
  isConfigured(): boolean;
  /** Search this source */
  search(opts: SearchOptions): Promise<StockAsset[]>;
  /** Fetch a single asset by native ID */
  getById?(nativeId: string): Promise<StockAsset | null>;
}

/* ── Cache Types ──────────────────────────────────────────────── */

export interface CachedAsset {
  /** Original asset id */
  assetId: string;
  /** Source this was cached from */
  source: StockSource;
  /** Size in bytes */
  sizeBytes: number;
  /** Content-Type */
  mimeType: string;
  /** Public R2 URL */
  r2Url: string;
  /** When it was cached */
  cachedAt: string;
  /** Original source URL (for re-download if needed) */
  originalUrl: string;
}

/* ── Helper Types ─────────────────────────────────────────────── */

/**
 * Derive an AspectRatio enum from raw pixel dimensions.
 * Used by adapters to normalize their source's dimension fields.
 */
export function deriveAspectRatio(width: number, height: number): AspectRatio {
  if (!width || !height) return 'other';
  const ratio = width / height;
  if (Math.abs(ratio - 16 / 9) < 0.05) return '16:9';
  if (Math.abs(ratio - 9 / 16) < 0.05) return '9:16';
  if (Math.abs(ratio - 1) < 0.05) return '1:1';
  if (Math.abs(ratio - 4 / 5) < 0.05) return '4:5';
  if (Math.abs(ratio - 4 / 3) < 0.05) return '4:3';
  if (Math.abs(ratio - 3 / 2) < 0.05) return '3:2';
  if (Math.abs(ratio - 2 / 3) < 0.05) return '2:3';
  if (Math.abs(ratio - 21 / 9) < 0.05) return '21:9';
  return 'other';
}

/**
 * Infer mood keywords from tags.
 * Used when a source doesn't explicitly label mood.
 */
export function inferMood(tags: string[]): ContentMood[] {
  const moods: ContentMood[] = [];
  const tagSet = new Set(tags.map(t => t.toLowerCase()));
  if (tagSet.has('dark') || tagSet.has('night') || tagSet.has('moody') || tagSet.has('black')) moods.push('dark');
  if (tagSet.has('bright') || tagSet.has('sunny') || tagSet.has('light') || tagSet.has('white')) moods.push('bright');
  if (tagSet.has('abstract') || tagSet.has('particles') || tagSet.has('geometric')) moods.push('abstract');
  if (tagSet.has('nature') || tagSet.has('forest') || tagSet.has('ocean') || tagSet.has('mountain')) moods.push('nature');
  if (tagSet.has('tech') || tagSet.has('technology') || tagSet.has('digital') || tagSet.has('cyber') || tagSet.has('code')) moods.push('tech');
  if (tagSet.has('city') || tagSet.has('urban') || tagSet.has('skyline') || tagSet.has('street')) moods.push('urban');
  if (tagSet.has('lifestyle') || tagSet.has('coffee') || tagSet.has('home')) moods.push('lifestyle');
  if (tagSet.has('business') || tagSet.has('corporate') || tagSet.has('office') || tagSet.has('meeting')) moods.push('corporate');
  if (tagSet.has('cinematic') || tagSet.has('film') || tagSet.has('movie')) moods.push('cinematic');
  if (tagSet.has('minimal') || tagSet.has('clean') || tagSet.has('simple')) moods.push('minimal');
  if (tagSet.has('vibrant') || tagSet.has('colorful') || tagSet.has('bright')) moods.push('vibrant');
  return moods;
}

/**
 * Build a globally-unique asset ID from source and native ID.
 */
export function makeAssetId(source: StockSource, nativeId: string | number): string {
  return `${source}:${nativeId}`;
}
