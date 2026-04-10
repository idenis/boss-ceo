/**
 * @module lib/media/cache
 * @description R2 download-and-cache helper for stock media assets.
 *
 * Given a normalized StockAsset, we:
 *   1. Fetch the downloadUrl bytes
 *   2. POST them to the BOSS media worker's /upload endpoint
 *   3. Return a CachedAsset pointing at the resulting public R2 URL
 *
 * The BOSS media worker already owns R2 auth + bucket layout, so we
 * don't touch R2 directly. We just use its HTTP surface.
 *
 * Errors are never thrown — on any failure we return a CachedAsset with
 * an empty r2Url and let the caller decide what to do.
 */

import type { StockAsset, CachedAsset } from './types';

const BOSS_MEDIA_WORKER = 'https://boss-media.cendien.workers.dev';

/* ── Helpers ──────────────────────────────────────────────────── */

/**
 * Best-effort extension inference from a URL path. Falls back to the
 * media type when the URL has no useful extension (common for
 * API-generated download links).
 */
function inferExtension(url: string, asset: StockAsset, mimeType?: string): string {
  // Try MIME type first — most reliable
  if (mimeType) {
    const mimeExt: Record<string, string> = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
      'image/svg+xml': 'svg',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/quicktime': 'mov',
    };
    const fromMime = mimeExt[mimeType.toLowerCase().split(';')[0].trim()];
    if (fromMime) return fromMime;
  }

  // Try URL path
  try {
    const u = new URL(url);
    const pathname = u.pathname;
    const lastDot = pathname.lastIndexOf('.');
    if (lastDot >= 0 && lastDot > pathname.lastIndexOf('/')) {
      const ext = pathname.slice(lastDot + 1).toLowerCase();
      // Sanity check — extensions are short and alphanumeric
      if (/^[a-z0-9]{1,5}$/.test(ext)) return ext;
    }
  } catch {
    // fall through
  }

  // Fallback by media type
  switch (asset.type) {
    case 'video':
      return 'mp4';
    case 'photo':
      return 'jpg';
    case 'vector':
      return 'svg';
    case 'illustration':
      return 'png';
    default:
      return 'bin';
  }
}

/** Build the canonical R2 key for a stock asset. */
function buildFileKey(asset: StockAsset, ext: string): string {
  return `stock/${asset.source}/${asset.type}/${asset.nativeId}.${ext}`;
}

/** Build the public URL the BOSS media worker serves this file at. */
function buildPublicUrl(fileKey: string): string {
  return `${BOSS_MEDIA_WORKER}/file/${fileKey}`;
}

/** Empty/failed CachedAsset stub. */
function emptyCached(asset: StockAsset): CachedAsset {
  return {
    assetId: asset.id,
    source: asset.source,
    sizeBytes: 0,
    mimeType: '',
    r2Url: '',
    cachedAt: new Date().toISOString(),
    originalUrl: asset.downloadUrl,
  };
}

/* ── Public API ───────────────────────────────────────────────── */

/**
 * Check whether an asset is already cached in R2 by HEAD-ing the
 * expected public URL. Returns the metadata if present, null if not.
 *
 * This is a lightweight lookup — it does NOT re-derive extension from
 * MIME type; it tries the common extensions for the asset's media type
 * until it finds one. If the caller wants to guarantee cache-hit they
 * should call cacheAsset() which is idempotent.
 */
export async function getCachedAsset(assetId: string): Promise<CachedAsset | null> {
  if (!assetId || typeof assetId !== 'string') return null;
  const colonIdx = assetId.indexOf(':');
  if (colonIdx <= 0) return null;

  const source = assetId.slice(0, colonIdx);
  const nativeId = assetId.slice(colonIdx + 1);

  // We don't know the type or extension from just the id, so probe the
  // common type/ext pairs. This is cheap — HEAD requests are tiny.
  const candidates: Array<{ type: string; ext: string }> = [
    { type: 'photo', ext: 'jpg' },
    { type: 'photo', ext: 'png' },
    { type: 'photo', ext: 'webp' },
    { type: 'video', ext: 'mp4' },
    { type: 'video', ext: 'webm' },
    { type: 'illustration', ext: 'png' },
    { type: 'vector', ext: 'svg' },
  ];

  for (const c of candidates) {
    const fileKey = `stock/${source}/${c.type}/${nativeId}.${c.ext}`;
    const url = buildPublicUrl(fileKey);
    try {
      const res = await fetch(url, { method: 'HEAD' });
      if (res.ok) {
        const sizeHeader = res.headers.get('content-length');
        const mimeType = res.headers.get('content-type') || '';
        return {
          assetId,
          source: source as CachedAsset['source'],
          sizeBytes: sizeHeader ? Number(sizeHeader) : 0,
          mimeType,
          r2Url: url,
          cachedAt: new Date().toISOString(),
          originalUrl: '',
        };
      }
    } catch {
      // Network blip — try next candidate
      continue;
    }
  }

  return null;
}

/**
 * Download an asset from its source and upload it to BOSS R2 via the
 * media worker. Idempotent-ish: if R2 already has the key, the worker
 * simply overwrites it with the same bytes (same key).
 *
 * On any failure (bad downloadUrl, worker error, etc) this returns a
 * CachedAsset with r2Url = '' so the caller can detect the failure
 * without a try/catch.
 */
export async function cacheAsset(asset: StockAsset): Promise<CachedAsset> {
  if (!asset || !asset.downloadUrl) {
    return emptyCached(asset);
  }

  // 1. Download the source bytes
  let bytes: ArrayBuffer;
  let sourceMime: string;
  try {
    const dlRes = await fetch(asset.downloadUrl, {
      // Some stock APIs 403 the default Node user-agent
      headers: { 'User-Agent': 'BOSS-Media-Cache/1.0' },
    });
    if (!dlRes.ok) {
      // eslint-disable-next-line no-console
      console.warn(`[cache] download failed ${dlRes.status} for ${asset.id}`);
      return emptyCached(asset);
    }
    sourceMime = dlRes.headers.get('content-type') || '';
    bytes = await dlRes.arrayBuffer();
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // eslint-disable-next-line no-console
    console.warn(`[cache] download threw for ${asset.id}:`, msg);
    return emptyCached(asset);
  }

  // 2. Derive key + upload
  const ext = inferExtension(asset.downloadUrl, asset, sourceMime);
  const filename = `${asset.nativeId}.${ext}`;
  const title = asset.title || asset.nativeId;

  const uploadUrl = new URL(`${BOSS_MEDIA_WORKER}/upload`);
  uploadUrl.searchParams.set('filename', filename);
  uploadUrl.searchParams.set('type', `stock-${asset.type}`);
  uploadUrl.searchParams.set('title', title);

  try {
    const upRes = await fetch(uploadUrl.toString(), {
      method: 'POST',
      headers: {
        'Content-Type': sourceMime || 'application/octet-stream',
        'X-Boss-User': 'stock-cache',
      },
      body: bytes,
    });

    if (!upRes.ok) {
      // eslint-disable-next-line no-console
      console.warn(`[cache] upload failed ${upRes.status} for ${asset.id}`);
      return emptyCached(asset);
    }

    const json = (await upRes.json()) as {
      ok?: boolean;
      id?: string;
      fileKey?: string;
      url?: string;
      size?: number;
    };

    if (!json.ok || !json.url) {
      return emptyCached(asset);
    }

    // Prefer the canonical stock/ key for future lookups, but use the
    // worker-returned URL since the worker decides the actual layout.
    return {
      assetId: asset.id,
      source: asset.source,
      sizeBytes: typeof json.size === 'number' ? json.size : bytes.byteLength,
      mimeType: sourceMime || 'application/octet-stream',
      r2Url: json.url,
      cachedAt: new Date().toISOString(),
      originalUrl: asset.downloadUrl,
    };
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // eslint-disable-next-line no-console
    console.warn(`[cache] upload threw for ${asset.id}:`, msg);
    return emptyCached(asset);
  }
}

/* ── Exposed for tests / debugging ────────────────────────────── */

export const __internal = { buildFileKey, buildPublicUrl, inferExtension };
