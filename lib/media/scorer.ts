/**
 * @module lib/media/scorer
 * @description Baseline relevance scorer for stock media search results.
 *
 * This is a simple heuristic scorer that ranks normalized StockAsset results
 * by token overlap with the query, tag matches, mood match, aspect ratio
 * match, and preferred-source ordering. It's intentionally cheap and
 * deterministic — a vector-embedding version can come later.
 */

import type {
  StockAsset,
  SearchOptions,
  StockSource,
} from './types';

/**
 * Split a free-text query into lowercased tokens (alphanumeric only),
 * dropping very short/stop-ish tokens so "the dark tech" doesn't match
 * everything.
 */
function tokenizeQuery(query: string): string[] {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
}

/**
 * Rank and sort StockAsset results against a SearchOptions.
 *
 * Signals (all additive):
 *   - Exact title match ............... +10
 *   - Query token in title ............ +4 per token
 *   - Tag match ....................... +3 per matching tag
 *   - Description contains query ...... +2
 *   - Mood match (opts.mood) .......... +5
 *   - Aspect ratio match .............. +4
 *   - Preferred source boost .......... decreasing by list index
 *
 * The sort is stable: equal scores preserve original adapter order so
 * callers still get a deterministic merge.
 */
export function rankResults(
  assets: StockAsset[],
  opts: SearchOptions,
): StockAsset[] {
  const query = (opts.query || '').trim().toLowerCase();
  const tokens = tokenizeQuery(query);

  // Build a source-preference map from opts.sources so earlier entries
  // get larger boosts. If opts.sources is undefined we skip this signal.
  const sourceBoost: Partial<Record<StockSource, number>> = {};
  if (opts.sources && opts.sources.length > 0) {
    opts.sources.forEach((src, idx) => {
      sourceBoost[src] = Math.max(0, opts.sources!.length - idx);
    });
  }

  const scored = assets.map((asset, originalIndex) => {
    let score = 0;

    const title = (asset.title || '').toLowerCase();
    const description = (asset.description || '').toLowerCase();

    // Exact title match
    if (query && title === query) {
      score += 10;
    }

    // Token-in-title matches
    if (tokens.length > 0 && title) {
      for (const tok of tokens) {
        if (title.includes(tok)) score += 4;
      }
    }

    // Tag matches — both raw query substring and per-token
    if (Array.isArray(asset.tags) && asset.tags.length > 0) {
      const tagSet = new Set(asset.tags.map((t) => t.toLowerCase()));
      for (const tok of tokens) {
        if (tagSet.has(tok)) score += 3;
      }
    }

    // Description contains the raw query
    if (query && description && description.includes(query)) {
      score += 2;
    }

    // Mood match
    if (opts.mood && Array.isArray(asset.mood) && asset.mood.includes(opts.mood)) {
      score += 5;
    }

    // Aspect ratio match
    if (opts.aspectRatio && asset.aspectRatio === opts.aspectRatio) {
      score += 4;
    }

    // Preferred source boost
    const sBoost = sourceBoost[asset.source];
    if (typeof sBoost === 'number') {
      score += sBoost;
    }

    return { asset, score, originalIndex };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.originalIndex - b.originalIndex;
  });

  return scored.map((s) => s.asset);
}
