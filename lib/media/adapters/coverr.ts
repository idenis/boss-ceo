/**
 * @module lib/media/adapters/coverr
 * @description Coverr stock video adapter.
 *
 * Coverr has no public API, so this adapter searches a curated static seed
 * catalog locally. Videos are licensed under the Coverr License — free
 * commercial use, no attribution required.
 */

import type { StockAdapter, StockAsset, SearchOptions } from '../types';
import { COVERR_CATALOG } from '../catalog/coverr-videos';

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
  source: 'coverr',
  types: ['video'],
  requiresApiKey: false,
  isConfigured: () => true,
  async search(opts) {
    const filtered = filter(COVERR_CATALOG, opts);
    const limit = opts.perSourceLimit ?? 20;
    const offset = opts.offset ?? 0;
    return filtered.slice(offset, offset + limit);
  },
  async getById(nativeId) {
    return COVERR_CATALOG.find((a) => a.nativeId === nativeId) ?? null;
  },
};

export default adapter;
