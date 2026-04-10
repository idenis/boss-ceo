/**
 * @module app/api/media/stock/cache/route
 * @description POST /api/media/stock/cache — download a stock asset to R2.
 *
 * Body: `{ assetId?: string; asset?: StockAsset }`
 *
 * Either supply a full StockAsset (fast path — no lookup) or an assetId
 * in the `source:nativeId` format which will be resolved via the
 * adapter's getById. Responds with a CachedAsset; on failure the
 * response still returns 200 but `r2Url` will be empty.
 */

import { cacheAsset, getCachedAsset } from '../../../../../lib/media/cache';
import { getAssetById } from '../../../../../lib/media/stock-media';
import type { StockAsset } from '../../../../../lib/media/types';

export const dynamic = 'force-dynamic';

interface CacheRequestBody {
  assetId?: string;
  asset?: StockAsset;
  /** If true, skip the cache lookup and force a re-download */
  force?: boolean;
}

export async function POST(req: Request): Promise<Response> {
  let body: CacheRequestBody;
  try {
    body = (await req.json()) as CacheRequestBody;
  } catch {
    return Response.json(
      { error: 'Invalid JSON body' },
      { status: 400 },
    );
  }

  let asset: StockAsset | null = body.asset ?? null;
  if (!asset && body.assetId) {
    asset = await getAssetById(body.assetId);
  }

  if (!asset) {
    return Response.json(
      { error: 'asset or assetId required (and assetId must resolve)' },
      { status: 400 },
    );
  }

  // Check cache unless force=true
  if (!body.force) {
    const existing = await getCachedAsset(asset.id);
    if (existing && existing.r2Url) {
      return Response.json({ ...existing, originalUrl: asset.downloadUrl, cached: true });
    }
  }

  const cached = await cacheAsset(asset);
  return Response.json(cached);
}
