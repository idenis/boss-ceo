/**
 * @module lib/media/adapters/freepik
 * @description Freepik mixed-asset adapter (photos, illustrations, vectors).
 *
 * Freepik has a paid API, but this adapter uses a curated free catalog to
 * avoid API fees. Attribution IS required on the free tier — each asset has
 * `attribution.required: true` and a link back to Freepik.
 */

import type { StockAdapter, StockAsset, SearchOptions } from '../types';
import { FREEPIK_CATALOG } from '../catalog/freepik-assets';

function matches(asset: StockAsset, opts: SearchOptions): boolean {
  const q = opts.query.toLowerCase().trim();
  if (!q) return true;
  const haystack = [asset.title, asset.description ?? '', ...asset.tags].join(' ').toLowerCase();
  const tokens = q.split(/\s+/);
  return tokens.every((tok) => haystack.includes(tok));
}

function filter(assets: StockAsset[], opts: SearchOptions): StockAsset[] {
  return assets.filter((a) => {
    if (!matches(a, opts)) return false;
    if (opts.types && !opts.types.includes(a.type)) return false;
    if (opts.aspectRatio && a.aspectRatio !== opts.aspectRatio) return false;
    if (opts.mood && (!a.mood || !a.mood.includes(opts.mood))) return false;
    if (opts.minDurationSec && a.durationSec && a.durationSec < opts.minDurationSec) return false;
    if (opts.maxDurationSec && a.durationSec && a.durationSec > opts.maxDurationSec) return false;
    if (opts.minWidth && a.width < opts.minWidth) return false;
    if (opts.orientation) {
      const isLandscape = a.width > a.height;
      const isPortrait = a.height > a.width;
      const isSquare = a.width === a.height;
      if (opts.orientation === 'landscape' && !isLandscape) return false;
      if (opts.orientation === 'portrait' && !isPortrait) return false;
      if (opts.orientation === 'square' && !isSquare) return false;
    }
    return true;
  });
}

const adapter: StockAdapter = {
  source: 'freepik',
  types: ['photo', 'illustration', 'vector'],
  requiresApiKey: false,
  isConfigured: () => true,
  async search(opts) {
    const filtered = filter(FREEPIK_CATALOG, opts);
    const limit = opts.perSourceLimit ?? 20;
    const offset = opts.offset ?? 0;
    return filtered.slice(offset, offset + limit);
  },
  async getById(nativeId) {
    return FREEPIK_CATALOG.find((a) => a.nativeId === nativeId) ?? null;
  },
};

export default adapter;
