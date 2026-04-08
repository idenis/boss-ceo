import { NextRequest, NextResponse } from 'next/server';

/**
 * GET /api/github?q=search+terms — Search GitHub repos
 * Uses GitHub's public search API (no auth needed, 10 req/min)
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get('q');
  if (!q) return NextResponse.json({ error: 'q parameter required' }, { status: 400 });

  try {
    const res = await fetch(
      `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&order=desc&per_page=10`,
      {
        headers: { Accept: 'application/vnd.github.v3+json', 'User-Agent': 'BOSS-CEO' },
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ error: `GitHub API: ${res.status}` }, { status: res.status });
    }

    const data = await res.json();
    const repos = (data.items || []).map((r: any) => ({
      id: r.id,
      name: r.full_name,
      description: r.description?.slice(0, 150) || '',
      stars: r.stargazers_count,
      language: r.language,
      license: r.license?.spdx_id || null,
      url: r.html_url,
      topics: r.topics?.slice(0, 5) || [],
      updatedAt: r.updated_at,
    }));

    return NextResponse.json({ total: data.total_count, repos });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
