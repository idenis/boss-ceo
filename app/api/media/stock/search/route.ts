/**
 * @module app/api/media/stock/search/route
 * @description GET /api/media/stock/search — unified stock media search.
 *
 * Query params:
 *   q              Free-text query (required)
 *   types          Comma-separated StockMediaType list
 *   sources        Comma-separated StockSource list
 *   aspect         AspectRatio filter
 *   mood           ContentMood filter
 *   min_dur        Minimum video duration in seconds
 *   max_dur        Maximum video duration in seconds
 *   orient         Orientation: landscape | portrait | square
 *   limit          Max merged results (default 40)
 *   per_source     Max results per source before merge (default 20)
 *
 * Never throws — the dispatcher collects partial failures in result.errors.
 */

import { searchStock } from '../../../../../lib/media/stock-media';
import type {
  SearchOptions,
  StockMediaType,
  StockSource,
  AspectRatio,
  ContentMood,
} from '../../../../../lib/media/types';

export const dynamic = 'force-dynamic';

function parseCsv<T extends string>(raw: string | null): T[] | undefined {
  if (!raw) return undefined;
  const parts = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean) as T[];
  return parts.length > 0 ? parts : undefined;
}

function parseNumber(raw: string | null): number | undefined {
  if (raw === null || raw === '') return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

export async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const query = url.searchParams.get('q') || '';

  if (!query) {
    return Response.json(
      { error: 'Missing query parameter "q"' },
      { status: 400 },
    );
  }

  const opts: SearchOptions = {
    query,
    types: parseCsv<StockMediaType>(url.searchParams.get('types')),
    sources: parseCsv<StockSource>(url.searchParams.get('sources')),
    aspectRatio: (url.searchParams.get('aspect') as AspectRatio | null) || undefined,
    mood: (url.searchParams.get('mood') as ContentMood | null) || undefined,
    minDurationSec: parseNumber(url.searchParams.get('min_dur')),
    maxDurationSec: parseNumber(url.searchParams.get('max_dur')),
    orientation:
      (url.searchParams.get('orient') as SearchOptions['orientation']) || undefined,
    limit: parseNumber(url.searchParams.get('limit')) ?? 40,
    perSourceLimit: parseNumber(url.searchParams.get('per_source')) ?? 20,
  };

  try {
    const result = await searchStock(opts);
    return Response.json(result);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    // Dispatcher is supposed to never throw, but belt-and-suspenders:
    return Response.json(
      {
        assets: [],
        total: 0,
        bySource: {},
        errors: [{ source: 'pexels', message: `dispatcher threw: ${message}` }],
        query: opts.query,
        durationMs: 0,
      },
      { status: 200 },
    );
  }
}
