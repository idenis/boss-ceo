import { NextRequest, NextResponse } from 'next/server';

/**
 * BOSS LinkedIn Intel — Search API
 * Proxies to the CF Worker (boss-intel-search) which has IPs that
 * search engines don't block. Falls back to direct Bing search.
 */

const CF_WORKER = 'https://boss-intel-search.cendien.workers.dev';

// ── Cache ─────────────────────────────────────────────────
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_TTL = 10 * 60 * 1000;

function getCached(key: string) {
  const entry = cache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.timestamp > CACHE_TTL) { cache.delete(key); return null; }
  return entry.data;
}

function setCache(key: string, data: any) {
  cache.set(key, { data, timestamp: Date.now() });
  if (cache.size > 100) {
    const now = Date.now();
    for (const [k, v] of cache) { if (now - v.timestamp > CACHE_TTL) cache.delete(k); }
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const topic = searchParams.get('topic')?.trim();
  const timeFilter = searchParams.get('time') || 'all';
  const typeFilter = searchParams.get('type') || 'all';

  if (!topic) {
    return NextResponse.json({ error: 'Missing topic parameter' }, { status: 400 });
  }

  const cacheKey = `${topic}:${timeFilter}:${typeFilter}`;
  const cached = getCached(cacheKey);
  if (cached) return NextResponse.json({ ...cached, cached: true });

  try {
    // Route through Cloudflare Worker (search engines don't block CF IPs)
    const workerUrl = `${CF_WORKER}?topic=${encodeURIComponent(topic)}&time=${timeFilter}&type=${typeFilter}`;
    const res = await fetch(workerUrl, {
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      throw new Error(`Worker returned ${res.status}`);
    }

    const data = await res.json();
    // Only cache if we got results (don't cache empty responses)
    if (data.posts && data.posts.length > 0) {
      setCache(cacheKey, data);
    }
    return NextResponse.json(data);
  } catch (err: any) {
    // Fallback: try direct Bing search from Vercel
    try {
      const bingUrl = `https://www.bing.com/search?q=${encodeURIComponent(`site:linkedin.com "${topic}"`)}&count=20`;
      const bingRes = await fetch(bingUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36',
          'Accept': 'text/html',
        },
        signal: AbortSignal.timeout(10000),
      });

      if (bingRes.ok) {
        const html = await bingRes.text();
        const posts: any[] = [];
        const blocks = html.split(/<li class="b_algo"/g);
        for (let i = 1; i < blocks.length; i++) {
          const block = blocks[i];
          const urlMatch = block.match(/href="(https?:\/\/[^"]*linkedin\.com[^"]*)"/);
          if (!urlMatch) continue;
          const titleMatch = block.match(/<h2[^>]*><a[^>]*>([^<]*(?:<[^>]*>[^<]*)*?)<\/a><\/h2>/);
          const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';
          if (title) {
            posts.push({
              id: Math.random().toString(36).slice(2, 11),
              url: urlMatch[1],
              title: title.replace(/ \| LinkedIn$/i, '').replace(/ - LinkedIn$/i, ''),
              snippet: '',
              author: 'LinkedIn User',
              type: urlMatch[1].includes('/posts/') ? 'post' : urlMatch[1].includes('/pulse/') ? 'pulse' : 'post',
            });
          }
        }

        const fallbackData = { topic, posts: posts.slice(0, 20), total: posts.length, timeFilter, typeFilter, sources: { bing_fallback: posts.length }, timestamp: new Date().toISOString() };
        setCache(cacheKey, fallbackData);
        return NextResponse.json(fallbackData);
      }
    } catch { /* final fallback failed */ }

    return NextResponse.json({ error: 'Search failed', detail: err.message, posts: [], total: 0 }, { status: 200 });
  }
}
