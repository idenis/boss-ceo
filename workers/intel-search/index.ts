/**
 * BOSS Intel Search Worker
 * Deployed on Cloudflare Workers to proxy search queries.
 * CF Worker IPs are not flagged by search engines like Vercel/AWS IPs.
 *
 * Deploy: cd workers/intel-search && wrangler deploy
 * Route: intel-search.cintrico.ai or similar
 */

export interface Env {}

interface SearchResult {
  url: string;
  title: string;
  snippet: string;
}

// ── DuckDuckGo HTML Search ──────────────────────────────────
async function searchDuckDuckGo(query: string): Promise<SearchResult[]> {
  const results: SearchResult[] = [];
  try {
    const res = await fetch('https://html.duckduckgo.com/html/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      body: `q=${encodeURIComponent(query)}&kl=us-en`,
    });

    if (!res.ok) return results;
    const html = await res.text();

    // DDG result links: class="result__a" with href containing uddg redirect
    const resultPattern = /class="result__a"[^>]*href="([^"]*)"[^>]*>([^<]*(?:<[^>]*>[^<]*)*?)<\/a>/g;
    const snippetPattern = /class="result__snippet"[^>]*>([^<]*(?:<[^>]*>[^<]*)*?)<\/(?:td|div|span|a)/g;

    const links: { url: string; title: string }[] = [];
    let match;
    while ((match = resultPattern.exec(html)) !== null) {
      let url = match[1];
      const uddg = url.match(/uddg=(https?[^&]+)/);
      if (uddg) url = decodeURIComponent(uddg[1]);
      const title = match[2].replace(/<[^>]+>/g, '').trim();
      if (url.includes('linkedin.com') && title) {
        links.push({ url, title });
      }
    }

    const snippets: string[] = [];
    while ((match = snippetPattern.exec(html)) !== null) {
      snippets.push(match[1].replace(/<[^>]+>/g, '').trim());
    }

    for (let i = 0; i < links.length; i++) {
      results.push({ ...links[i], snippet: snippets[i] || '' });
    }
  } catch { /* swallow */ }
  return results;
}

// ── Google Search ───────────────────────────────────────────
async function searchGoogle(query: string, tbs: string): Promise<SearchResult[]> {
  const results: SearchResult[] = [];
  try {
    const url = `https://www.google.com/search?q=${encodeURIComponent(query)}&num=20&hl=en${tbs}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
    });

    if (!res.ok) return results;
    const html = await res.text();

    // Extract URLs from Google's /url?q= redirect pattern
    const urlPattern = /\/url\?q=(https?:\/\/[^&"]+)/g;
    const urls: string[] = [];
    let match;
    while ((match = urlPattern.exec(html)) !== null) {
      const decoded = decodeURIComponent(match[1]);
      if (decoded.includes('linkedin.com') && !urls.includes(decoded)) {
        urls.push(decoded);
      }
    }

    // Extract titles from h3 tags
    const h3Pattern = /<h3[^>]*>([^<]*(?:<(?!\/h3>)[^<]*)*)<\/h3>/g;
    const titles: string[] = [];
    while ((match = h3Pattern.exec(html)) !== null) {
      titles.push(match[1].replace(/<[^>]+>/g, '').trim());
    }

    // Extract snippets
    const snippetClasses = ['VwiC3b', 'IsZvec', 'hgKElc', 'st'];
    const snippetPatternStr = snippetClasses.map(c =>
      `<(?:span|div)[^>]*class="[^"]*${c}[^"]*"[^>]*>([^<]*(?:<[^>]*>[^<]*)*?)<\\/(?:span|div)>`
    ).join('|');
    const snippetRegex = new RegExp(snippetPatternStr, 'g');
    const snippets: string[] = [];
    while ((match = snippetRegex.exec(html)) !== null) {
      const text = (match[1] || match[2] || match[3] || match[4] || '').replace(/<[^>]+>/g, '').trim();
      if (text.length > 20) snippets.push(text);
    }

    for (let i = 0; i < urls.length && i < 20; i++) {
      results.push({
        url: urls[i],
        title: titles[i] || `LinkedIn: ${urls[i].split('/').pop()?.replace(/-/g, ' ') || 'Post'}`,
        snippet: snippets[i] || '',
      });
    }
  } catch { /* swallow */ }
  return results;
}

// ── Bing Search ─────────────────────────────────────────────
async function searchBing(query: string): Promise<SearchResult[]> {
  const results: SearchResult[] = [];
  try {
    const url = `https://www.bing.com/search?q=${encodeURIComponent(query)}&count=15`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
        'Accept': 'text/html',
      },
    });

    if (!res.ok) return results;
    const html = await res.text();

    const blocks = html.split(/<li class="b_algo"/g);
    for (let i = 1; i < blocks.length; i++) {
      const block = blocks[i];
      const urlMatch = block.match(/href="(https?:\/\/[^"]*linkedin\.com[^"]*)"/);
      if (!urlMatch) continue;
      const titleMatch = block.match(/<a[^>]*>([^<]*(?:<[^>]*>[^<]*)*?)<\/a>/);
      const title = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, '').trim() : '';
      const snippetMatch = block.match(/<p[^>]*>([^<]*(?:<[^>]*>[^<]*)*?)<\/p>/);
      const snippet = snippetMatch ? snippetMatch[1].replace(/<[^>]+>/g, '').trim() : '';
      if (title) results.push({ url: urlMatch[1], title, snippet });
    }
  } catch { /* swallow */ }
  return results;
}

// ── Helpers ─────────────────────────────────────────────────
function formatName(slug: string): string {
  return slug.split('-').filter(w => !/^\d+$/.test(w) && w.length > 0)
    .map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

function extractAuthorAndCompany(title: string, url: string, snippet: string): { author: string; company: string; authorTitle: string } {
  let author = '';
  let company = '';
  let authorTitle = '';

  // 1. Extract from URL patterns
  const postMatch = url.match(/linkedin\.com\/posts\/([^_]+)/);
  if (postMatch) {
    author = formatName(postMatch[1].replace(/-\w{6,}$/, ''));
  }

  const companyMatch = url.match(/linkedin\.com\/company\/([^/?]+)/);
  if (companyMatch) {
    company = formatName(companyMatch[1]);
    if (!author) author = company;
  }

  const profileMatch = url.match(/linkedin\.com\/in\/([^/?]+)/);
  if (profileMatch) {
    author = formatName(profileMatch[1]);
  }

  // 2. Extract from title patterns: "John Doe on LinkedIn: ..."
  if (!author || author === 'LinkedIn User') {
    const titleAuthor = title.match(/^(.+?)\s+(?:on LinkedIn|posted on|shared a post|shared)/i);
    if (titleAuthor) author = titleAuthor[1].trim();
  }

  // 3. Extract "Author Name - Title at Company" from title
  const dashPattern = title.match(/^([^-–]+)\s*[-–]\s*([^|]+)/);
  if (dashPattern && !author) {
    author = dashPattern[1].trim();
    const roleCompany = dashPattern[2].trim();
    const atMatch = roleCompany.match(/(.+?)\s+(?:at|@)\s+(.+)/i);
    if (atMatch) {
      authorTitle = atMatch[1].trim();
      company = atMatch[2].trim();
    }
  }

  // 4. Extract company from snippet: "... at CompanyName ..."
  if (!company && snippet) {
    const snippetCompany = snippet.match(/(?:at|@|from)\s+([A-Z][A-Za-z0-9 &.]+?)(?:\s*[,.|·]|\s+(?:is|has|we|the|and|for|in|a|an))/);
    if (snippetCompany) company = snippetCompany[1].trim();
  }

  // 5. Extract role from snippet
  if (!authorTitle && snippet) {
    const rolePatterns = [
      /(?:CEO|CTO|CFO|COO|VP|Director|Manager|Head|Lead|Founder|Co-founder|President|Partner|Principal|Analyst|Engineer|Consultant)[^,.|]*/i,
    ];
    for (const p of rolePatterns) {
      const m = snippet.match(p);
      if (m) { authorTitle = m[0].trim(); break; }
    }
  }

  // 6. Pulse articles: author from URL
  const pulseAuthor = url.match(/linkedin\.com\/pulse\/[^/]+-([^/?]+)/);
  if (pulseAuthor && !author) {
    author = formatName(pulseAuthor[1]);
  }

  return {
    author: author || 'LinkedIn User',
    company: company || '',
    authorTitle: authorTitle || '',
  };
}

function detectPostType(url: string): string {
  if (url.includes('/pulse/')) return 'pulse';
  if (url.includes('/posts/')) return 'post';
  if (url.includes('/company/')) return 'company';
  if (url.includes('/article/')) return 'article';
  return 'post';
}

// ── Worker Handler ──────────────────────────────────────────
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // CORS
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
        },
      });
    }

    const url = new URL(request.url);
    const topic = url.searchParams.get('topic')?.trim();
    const timeFilter = url.searchParams.get('time') || 'all';
    const typeFilter = url.searchParams.get('type') || 'all';

    if (!topic) {
      return Response.json({ error: 'Missing topic parameter' }, { status: 400 });
    }

    let tbs = '';
    if (timeFilter === '24h') tbs = '&tbs=qdr:d';
    else if (timeFilter === 'week') tbs = '&tbs=qdr:w';
    else if (timeFilter === 'month') tbs = '&tbs=qdr:m';

    // Multiple query variations for maximum coverage
    const queries = {
      // Tight LinkedIn-specific queries
      linkedinPosts: `site:linkedin.com/posts "${topic}"`,
      linkedinPulse: `site:linkedin.com/pulse "${topic}"`,
      linkedinGeneral: `site:linkedin.com "${topic}"`,
      // Broader queries that catch LinkedIn results mixed with others
      linkedinBroad: `linkedin.com "${topic}"`,
      // Topic + LinkedIn keyword (catches results search engines index differently)
      topicLinkedin: `"${topic}" LinkedIn post`,
      topicLinkedinArticle: `"${topic}" LinkedIn article`,
    };

    // Spread queries across ALL engines in parallel for maximum coverage
    const searchPromises = [
      // DuckDuckGo — most reliable from CF Workers
      searchDuckDuckGo(queries.linkedinGeneral),
      searchDuckDuckGo(queries.linkedinPosts),
      searchDuckDuckGo(queries.linkedinPulse),
      searchDuckDuckGo(queries.linkedinBroad),
      // Google — may work, may not
      searchGoogle(queries.linkedinPosts, tbs),
      searchGoogle(queries.linkedinGeneral, tbs),
      // Bing — usually works from CF
      searchBing(queries.linkedinPosts),
      searchBing(queries.linkedinGeneral),
      searchBing(queries.topicLinkedin),
    ];

    const results = await Promise.all(searchPromises);
    const [ddg1, ddg2, ddg3, ddg4, g1, g2, b1, b2, b3] = results;

    // Merge all results
    const allResults = [...ddg1, ...ddg2, ...ddg3, ...ddg4, ...g1, ...g2, ...b1, ...b2, ...b3];
    const seen = new Set<string>();
    const unique = allResults.filter((r) => {
      const norm = r.url.split('?')[0].replace(/\/$/, '');
      if (seen.has(norm)) return false;
      seen.add(norm);
      return true;
    });

    // Transform
    let posts = unique.map((r) => {
      const cleanTitle = r.title.replace(/ \| LinkedIn$/i, '').replace(/ - LinkedIn$/i, '').trim();
      const { author, company, authorTitle } = extractAuthorAndCompany(cleanTitle, r.url, r.snippet);
      return {
        id: Math.random().toString(36).slice(2, 11),
        url: r.url,
        title: cleanTitle,
        snippet: r.snippet.slice(0, 300),
        author,
        company,
        authorTitle,
        type: detectPostType(r.url),
      };
    });

    // Filter junk URLs but keep anything LinkedIn-content related
    posts = posts.filter((p) =>
      p.url.includes('linkedin.com') &&
      !p.url.includes('/login') && !p.url.includes('/help') &&
      !p.url.includes('/legal') && !p.url.includes('/signup') &&
      !p.url.includes('/learning/') && !p.url.includes('/premium') &&
      !p.url.includes('/jobs/') && !p.url.includes('/salary/') &&
      p.title.length > 5
    );

    if (typeFilter !== 'all') {
      posts = posts.filter((p) => p.type === typeFilter);
    }

    return Response.json({
      topic,
      posts: posts.slice(0, 30),
      total: Math.min(posts.length, 30),
      timeFilter,
      typeFilter,
      sources: {
        duckduckgo: ddg1.length + ddg2.length + ddg3.length + ddg4.length,
        google: g1.length + g2.length,
        bing: b1.length + b2.length + b3.length,
      },
      timestamp: new Date().toISOString(),
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=600', // 10 min edge cache
      },
    });
  },
};
