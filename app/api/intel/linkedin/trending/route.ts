import { NextRequest, NextResponse } from 'next/server';

/**
 * BOSS LinkedIn Intel — Trending Topics API
 * Fetches a curated set of trending business topics by querying the
 * CF Worker for post volume, then ranks and caches results for 2 hours.
 */

const CF_WORKER = 'https://boss-intel-search.cendien.workers.dev';
const CACHE_TTL = 2 * 60 * 60 * 1000; // 2 hours

// ── Curated topic pool ─────────────────────────────────
interface TopicDef {
  topic: string;
  category: string;
}

const TOPIC_POOL: TopicDef[] = [
  // AI/Tech
  { topic: 'AI Agents', category: 'AI/Tech' },
  { topic: 'LLMs in Enterprise', category: 'AI/Tech' },
  { topic: 'Computer Vision', category: 'AI/Tech' },
  { topic: 'MLOps', category: 'AI/Tech' },
  { topic: 'Generative AI', category: 'AI/Tech' },
  { topic: 'AI Ethics', category: 'AI/Tech' },
  { topic: 'No-Code Platforms', category: 'AI/Tech' },
  { topic: 'Cloud Migration', category: 'AI/Tech' },
  // Business
  { topic: 'SaaS Pricing', category: 'Business' },
  { topic: 'Product-Led Growth', category: 'Business' },
  { topic: 'Revenue Operations', category: 'Business' },
  { topic: 'GTM Strategy', category: 'Business' },
  { topic: 'Customer Success', category: 'Business' },
  { topic: 'Startup Fundraising', category: 'Business' },
  // Leadership
  { topic: 'Remote Work Culture', category: 'Leadership' },
  { topic: 'Employee Experience', category: 'Leadership' },
  { topic: 'DEI Initiatives', category: 'Leadership' },
  { topic: 'Executive Coaching', category: 'Leadership' },
  { topic: 'Burnout Prevention', category: 'Leadership' },
  { topic: 'Talent Acquisition', category: 'Leadership' },
  // Industry
  { topic: 'Fintech Innovation', category: 'Industry' },
  { topic: 'HealthTech', category: 'Industry' },
  { topic: 'Climate Tech', category: 'Industry' },
  { topic: 'EdTech', category: 'Industry' },
  { topic: 'PropTech', category: 'Industry' },
  { topic: 'Legal Tech', category: 'Industry' },
  { topic: 'MarTech', category: 'Industry' },
  // Skills
  { topic: 'Prompt Engineering', category: 'Skills' },
  { topic: 'Data Engineering', category: 'Skills' },
  { topic: 'DevOps Best Practices', category: 'Skills' },
  { topic: 'Growth Marketing', category: 'Skills' },
  { topic: 'Sales Enablement', category: 'Skills' },
];

// ── In-memory cache ─────────────────────────────────────
interface TrendingResult {
  topic: string;
  category: string;
  score: number;
  sampleTitle?: string;
  postCount: number;
}

let trendingCache: {
  data: TrendingResult[];
  timestamp: number;
  category?: string;
} | null = null;

let categoryCache = new Map<string, { data: TrendingResult[]; timestamp: number }>();

// ── Helpers ─────────────────────────────────────────────
function shuffleAndPick<T>(arr: T[], count: number): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy.slice(0, count);
}

async function fetchPostCount(topic: string): Promise<{ count: number; sampleTitle?: string }> {
  try {
    const url = `${CF_WORKER}/?topic=${encodeURIComponent(topic)}&time=week&type=all`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return { count: 0 };
    const data = await res.json();
    const posts = data.posts || [];
    return {
      count: posts.length || data.total || 0,
      sampleTitle: posts[0]?.title || undefined,
    };
  } catch {
    return { count: 0 };
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') || '';
  const savedTopics = searchParams.get('saved') || '';
  const forceRefresh = searchParams.get('refresh') === 'true';

  // ── Check cache ─────────────────────────────────────
  const cacheKey = category || '__all__';
  const cached = category
    ? categoryCache.get(cacheKey)
    : trendingCache;

  if (cached && !forceRefresh && Date.now() - cached.timestamp < CACHE_TTL) {
    // Build personalized section from saved topics if provided
    const personalized = savedTopics
      ? savedTopics.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 5)
      : [];

    return NextResponse.json({
      trending: cached.data,
      personalized,
      cached: true,
      categories: [...new Set(TOPIC_POOL.map((t) => t.category))],
    });
  }

  // ── Select topics to probe ───────────────────────────
  let pool = TOPIC_POOL;
  if (category) {
    pool = TOPIC_POOL.filter((t) => t.category === category);
  }

  // Pick 10 random topics (or all if filtered category has fewer)
  const selected = category ? pool : shuffleAndPick(pool, 10);

  // ── Fetch post counts in parallel (batched) ──────────
  const results = await Promise.all(
    selected.map(async (item) => {
      const { count, sampleTitle } = await fetchPostCount(item.topic);
      return {
        topic: item.topic,
        category: item.category,
        postCount: count,
        sampleTitle,
        score: 0, // computed below
      };
    })
  );

  // ── Compute trending scores ──────────────────────────
  const maxCount = Math.max(...results.map((r) => r.postCount), 1);
  for (const r of results) {
    r.score = Math.round((r.postCount / maxCount) * 100);
  }

  // Sort by score descending, take top 10
  const ranked = results.sort((a, b) => b.score - a.score).slice(0, 10);

  // ── Cache ────────────────────────────────────────────
  const cacheEntry = { data: ranked, timestamp: Date.now() };
  if (category) {
    categoryCache.set(cacheKey, cacheEntry);
  } else {
    trendingCache = cacheEntry;
  }

  // Prune old category cache entries
  if (categoryCache.size > 20) {
    const now = Date.now();
    for (const [k, v] of categoryCache) {
      if (now - v.timestamp > CACHE_TTL) categoryCache.delete(k);
    }
  }

  // ── Personalized from saved searches ─────────────────
  const personalized = savedTopics
    ? savedTopics.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 5)
    : [];

  return NextResponse.json({
    trending: ranked,
    personalized,
    cached: false,
    categories: [...new Set(TOPIC_POOL.map((t) => t.category))],
  });
}
