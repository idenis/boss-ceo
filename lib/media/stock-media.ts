/**
 * @module lib/media/stock-media
 * @description Central dispatcher for the BOSS stock media library.
 *
 * Fans out a single SearchOptions to every registered StockAdapter in
 * parallel (Promise.allSettled), merges results, ranks them via the
 * baseline scorer, and returns a unified SearchResult. Partial failures
 * (one adapter throwing) never kill the whole search — errors are
 * collected in `errors` and the dispatcher returns whatever succeeded.
 *
 * Adapters are loaded via dynamic import with try/catch so this file
 * compiles and runs even when some adapter modules don't exist yet
 * (parallel workstreams). Each import path is a static string so
 * bundlers can tree-shake correctly.
 */

import type {
  StockAdapter,
  StockAsset,
  StockSource,
  StockMediaType,
  SearchOptions,
  SearchResult,
} from './types';
import { rankResults } from './scorer';

// All 8 adapters now exist on disk. Import them statically so webpack
// bundles them properly. Each adapter is defensive about missing API
// keys — adapters without keys return empty results instead of throwing.
import pexelsAdapter from './adapters/pexels';
import pixabayAdapter from './adapters/pixabay';
import unsplashAdapter from './adapters/unsplash';
import mixkitAdapter from './adapters/mixkit';
import coverrAdapter from './adapters/coverr';
import stocksnapAdapter from './adapters/stocksnap';
import reshotAdapter from './adapters/reshot';
import freepikAdapter from './adapters/freepik';

/* ── Adapter registry ─────────────────────────────────────────── */

const ADAPTERS: StockAdapter[] = [
  pexelsAdapter,
  pixabayAdapter,
  unsplashAdapter,
  mixkitAdapter,
  coverrAdapter,
  stocksnapAdapter,
  reshotAdapter,
  freepikAdapter,
];

async function loadAdapters(): Promise<StockAdapter[]> {
  return ADAPTERS;
}

/* ── Public API ───────────────────────────────────────────────── */

/**
 * Search every (configured, filtered) adapter in parallel and return a
 * merged, ranked SearchResult. Never throws — errors become entries in
 * `result.errors`.
 */
export async function searchStock(opts: SearchOptions): Promise<SearchResult> {
  const startedAt = Date.now();
  const perSourceLimit = opts.perSourceLimit ?? 20;
  const limit = opts.limit ?? 40;

  const adapters = await loadAdapters();

  // Filter by requested sources (if any) and configured state
  const filtered = adapters.filter((a) => {
    if (opts.sources && opts.sources.length > 0 && !opts.sources.includes(a.source)) {
      return false;
    }
    try {
      return a.isConfigured();
    } catch {
      return false;
    }
  });

  const perSourceOpts: SearchOptions = { ...opts, perSourceLimit, limit: perSourceLimit };

  const settled = await Promise.allSettled(
    filtered.map((adapter) =>
      adapter
        .search(perSourceOpts)
        .then((assets) => ({ adapter, assets }))
        .catch((err: unknown) => {
          // Re-throw so Promise.allSettled catches and classifies it
          throw { adapter, err };
        }),
    ),
  );

  const merged: StockAsset[] = [];
  const bySource: Partial<Record<StockSource, number>> = {};
  const errors: Array<{ source: StockSource; message: string }> = [];

  for (const r of settled) {
    if (r.status === 'fulfilled') {
      const { adapter, assets } = r.value;
      const safeAssets = Array.isArray(assets) ? assets : [];
      bySource[adapter.source] = safeAssets.length;
      merged.push(...safeAssets);
    } else {
      const reason = r.reason as { adapter?: StockAdapter; err?: unknown } | undefined;
      const adapter = reason?.adapter;
      const err = reason?.err;
      const message = err instanceof Error ? err.message : String(err ?? 'unknown adapter error');
      if (adapter) {
        errors.push({ source: adapter.source, message });
        bySource[adapter.source] = 0;
      }
    }
  }

  // Rank and truncate
  const ranked = rankResults(merged, opts).slice(0, limit);

  return {
    assets: ranked,
    total: merged.length,
    bySource,
    errors,
    query: opts.query,
    durationMs: Date.now() - startedAt,
  };
}

/**
 * Fetch a single asset by its globally-unique id: `source:nativeId`.
 * Returns null if the source is unknown, the adapter lacks getById, or
 * the adapter returns null / throws.
 */
export async function getAssetById(id: string): Promise<StockAsset | null> {
  if (!id || typeof id !== 'string') return null;
  const colonIdx = id.indexOf(':');
  if (colonIdx <= 0 || colonIdx === id.length - 1) return null;

  const source = id.slice(0, colonIdx) as StockSource;
  const nativeId = id.slice(colonIdx + 1);

  const adapters = await loadAdapters();
  const adapter = adapters.find((a) => a.source === source);
  if (!adapter || typeof adapter.getById !== 'function') return null;

  try {
    const asset = await adapter.getById(nativeId);
    return asset ?? null;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // eslint-disable-next-line no-console
    console.warn(`[stock-media] getAssetById failed for ${id}:`, msg);
    return null;
  }
}

/**
 * List all registered adapters with their configuration state.
 * Useful for debugging and admin/status UIs.
 */
export async function listAdapters(): Promise<
  Array<{ source: StockSource; configured: boolean; types: StockMediaType[] }>
> {
  const adapters = await loadAdapters();
  return adapters.map((a) => {
    let configured = false;
    try {
      configured = a.isConfigured();
    } catch {
      configured = false;
    }
    return { source: a.source, configured, types: [...a.types] };
  });
}
