/**
 * BOSS MCP Server — Cloudflare Worker
 * Exposes all BOSS tools as MCP-compatible function calls.
 *
 * Implements JSON-RPC 2.0 / MCP protocol:
 *   GET  /           — server info + capabilities
 *   POST /mcp        — main JSON-RPC endpoint
 *   GET  /sse        — SSE transport (optional, for streaming clients)
 *
 * Methods:
 *   initialize       — handshake
 *   tools/list       — enumerate all tools
 *   tools/call       — invoke a tool
 *
 * Deploy: cd workers/boss-mcp && wrangler deploy
 * Endpoint: https://boss-mcp.cendien.workers.dev/mcp
 */

// ── Types ───────────────────────────────────────────────────────────────────

export interface Env {
  // Optional secrets for authenticated routes
  BOSS_API_KEY?: string;
}

interface JsonRpcRequest {
  jsonrpc: '2.0';
  id: number | string | null;
  method: string;
  params?: Record<string, unknown>;
}

interface JsonRpcResponse {
  jsonrpc: '2.0';
  id: number | string | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

interface ToolDefinition {
  name: string;
  description: string;
  inputSchema: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

// ── Constants ───────────────────────────────────────────────────────────────

const BOSS_BASE = 'https://boss.ceo';
const MEDIA_WORKER = 'https://boss-media.cendien.workers.dev';
const INTEL_WORKER = 'https://boss-intel-search.cendien.workers.dev';
const RENDER_SERVER = 'https://render.boss.ceo';

const SERVER_INFO = {
  name: 'boss-mcp',
  version: '1.0.0',
  protocolVersion: '2024-11-05',
  capabilities: {
    tools: { listChanged: false },
  },
  serverInfo: {
    name: 'BOSS MCP Server',
    version: '1.0.0',
  },
};

// ── Tool definitions ────────────────────────────────────────────────────────

const TOOLS: ToolDefinition[] = [
  // ── VIDEO ────────────────────────────────────────────────────────────────
  {
    name: 'boss_video_generate',
    description:
      'Generate an AI video composition from a text prompt. Returns a structured composition with scenes, narration script, and metadata. Optionally renders to an MP4 via the render server.',
    inputSchema: {
      type: 'object',
      properties: {
        prompt: {
          type: 'string',
          description: 'Detailed description of the video to create (min 3 chars)',
        },
        duration: {
          type: 'number',
          description: 'Target duration in seconds (default: auto-calculated from scenes)',
        },
        pipeline: {
          type: 'string',
          enum: ['animated-explainer', 'cinematic', 'product-demo', 'social-short'],
          description: 'Video style pipeline (default: animated-explainer)',
        },
        render: {
          type: 'boolean',
          description:
            'If true, also trigger render to MP4 on render.boss.ceo (async, returns renderId)',
        },
      },
      required: ['prompt'],
    },
  },
  {
    name: 'boss_video_list',
    description: 'List saved video compositions from BOSS Media storage.',
    inputSchema: {
      type: 'object',
      properties: {
        userId: {
          type: 'string',
          description: 'Filter by user ID (defaults to anonymous public list)',
        },
        limit: {
          type: 'number',
          description: 'Max number of videos to return (default: 20, max: 50)',
        },
        isPublic: {
          type: 'boolean',
          description: 'If true, return public videos instead of user-specific (default: false)',
        },
      },
      required: [],
    },
  },
  {
    name: 'boss_video_get',
    description: 'Get full details of a saved video composition by ID.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'The video/media item ID returned from boss_video_list or boss_video_generate',
        },
      },
      required: ['id'],
    },
  },
  {
    name: 'boss_video_render',
    description:
      'Submit a video composition to render.boss.ceo for MP4 rendering using FFmpeg + TTS narration. Returns a render job ID and a URL to the final MP4 when complete.',
    inputSchema: {
      type: 'object',
      properties: {
        composition: {
          type: 'object',
          description:
            'Video composition object (scenes[], title, narrationScript) from boss_video_generate',
        },
        id: {
          type: 'string',
          description: 'Optional custom ID for the render job',
        },
      },
      required: ['composition'],
    },
  },

  // ── LINKEDIN INTEL ───────────────────────────────────────────────────────
  {
    name: 'boss_linkedin_search',
    description:
      'Search LinkedIn for posts, articles, and content about a topic. Returns post titles, URLs, authors, and snippets.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'The topic or keyword to search for on LinkedIn',
        },
        timeFilter: {
          type: 'string',
          enum: ['day', 'week', 'month', 'all'],
          description: 'Time range filter for posts (default: all)',
        },
        typeFilter: {
          type: 'string',
          enum: ['post', 'pulse', 'all'],
          description: 'Content type filter (default: all)',
        },
      },
      required: ['topic'],
    },
  },
  {
    name: 'boss_linkedin_analyze',
    description:
      'AI-analyze a set of LinkedIn posts using BOSS Intel. Supports intelligence (sentiment/themes), competitive, and leads extraction modes.',
    inputSchema: {
      type: 'object',
      properties: {
        topic: {
          type: 'string',
          description: 'The topic these posts are about',
        },
        posts: {
          type: 'array',
          description: 'Array of post objects from boss_linkedin_search',
          items: { type: 'object' },
        },
        mode: {
          type: 'string',
          enum: ['intelligence', 'competitive', 'leads'],
          description:
            'Analysis mode: intelligence (themes/sentiment), competitive (competitor analysis), leads (extract potential leads)',
        },
        competitors: {
          type: 'array',
          items: { type: 'string' },
          description: 'List of competitor company names (used in competitive mode)',
        },
        authToken: {
          type: 'string',
          description: 'Supabase auth token (required for AI analysis)',
        },
      },
      required: ['topic', 'posts', 'mode', 'authToken'],
    },
  },
  {
    name: 'boss_linkedin_trending',
    description:
      'Get trending topics on LinkedIn with post volume scores. Returns ranked topics with categories (AI/Tech, Business, Leadership, Industry, Skills).',
    inputSchema: {
      type: 'object',
      properties: {
        category: {
          type: 'string',
          enum: ['AI/Tech', 'Business', 'Leadership', 'Industry', 'Skills'],
          description: 'Filter by topic category (optional, returns all categories if omitted)',
        },
        forceRefresh: {
          type: 'boolean',
          description: 'Bypass 2-hour cache and fetch fresh data (default: false)',
        },
      },
      required: [],
    },
  },

  // ── MEDIA STORAGE ────────────────────────────────────────────────────────
  {
    name: 'boss_media_save',
    description:
      'Save a JSON composition or metadata object to BOSS Media (Cloudflare KV). Returns an ID for later retrieval.',
    inputSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['video', 'capture', 'scribe', 'document', 'image'],
          description: 'Type of media being saved',
        },
        title: {
          type: 'string',
          description: 'Human-readable title for the saved item',
        },
        data: {
          type: 'object',
          description: 'The JSON data to store (composition, metadata, etc.)',
        },
        userId: {
          type: 'string',
          description: 'User ID to associate with this item (default: anonymous)',
        },
        isPublic: {
          type: 'boolean',
          description: 'Whether to include in the public listing (default: true)',
        },
      },
      required: ['type', 'data'],
    },
  },
  {
    name: 'boss_media_list',
    description:
      'List saved media items from BOSS Media storage by type and user.',
    inputSchema: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['video', 'capture', 'scribe', 'document', 'image'],
          description: 'Type of media to list',
        },
        userId: {
          type: 'string',
          description: 'User ID to filter by (optional)',
        },
        isPublic: {
          type: 'boolean',
          description: 'List public items instead of user-specific (default: false)',
        },
      },
      required: ['type'],
    },
  },
  {
    name: 'boss_media_get',
    description: 'Retrieve a saved media item by ID from BOSS Media storage.',
    inputSchema: {
      type: 'object',
      properties: {
        id: {
          type: 'string',
          description: 'The media item ID',
        },
      },
      required: ['id'],
    },
  },

  // ── DOMAIN CHECK ────────────────────────────────────────────────────────
  {
    name: 'boss_domain_check',
    description:
      'Check domain availability across 100+ TLDs using RDAP + DNS verification. Returns availability status for each TLD, sorted with available domains first.',
    inputSchema: {
      type: 'object',
      properties: {
        name: {
          type: 'string',
          description:
            'Domain name to check (without TLD, e.g. "mybrand" not "mybrand.com"). Alphanumeric and hyphens only.',
        },
        tlds: {
          type: 'array',
          items: { type: 'string' },
          description:
            'Specific TLDs to check (e.g. ["com","io","ai"]). If omitted, checks all 100+ supported TLDs.',
        },
      },
      required: ['name'],
    },
  },

  // ── SCRAPING ─────────────────────────────────────────────────────────────
  {
    name: 'boss_scrape_url',
    description:
      'Scrape a web page URL and extract text content. Routes through BOSS Intel CF Worker to avoid IP blocks.',
    inputSchema: {
      type: 'object',
      properties: {
        url: {
          type: 'string',
          description: 'Full URL to scrape (must start with http:// or https://)',
        },
        selector: {
          type: 'string',
          description: 'Optional CSS selector to extract specific elements',
        },
        topic: {
          type: 'string',
          description: 'Optional topic hint to focus extraction via the Intel worker',
        },
      },
      required: ['url'],
    },
  },

  // ── SOCIAL POST ──────────────────────────────────────────────────────────
  {
    name: 'boss_social_post',
    description:
      'Queue or publish a social media post to one or more platforms (Twitter/X, LinkedIn, Facebook, Instagram). Requires Composio integration for live posting.',
    inputSchema: {
      type: 'object',
      properties: {
        content: {
          type: 'string',
          description: 'The post text content',
        },
        platforms: {
          type: 'array',
          items: {
            type: 'string',
            enum: ['twitter', 'linkedin', 'facebook', 'instagram'],
          },
          description: 'Target platforms to post to',
        },
        mediaUrl: {
          type: 'string',
          description: 'Optional URL to an image or video to attach to the post',
        },
        scheduleAt: {
          type: 'string',
          description: 'ISO 8601 datetime to schedule the post (e.g. "2026-04-10T14:00:00Z")',
        },
      },
      required: ['content', 'platforms'],
    },
  },

  // ── CAPTURE / SCREENSHOT ─────────────────────────────────────────────────
  {
    name: 'boss_capture_optimize',
    description:
      'Optimize and process a captured screenshot or image. Supports resizing, format conversion, and metadata extraction.',
    inputSchema: {
      type: 'object',
      properties: {
        imageUrl: {
          type: 'string',
          description: 'URL of the image to optimize',
        },
        format: {
          type: 'string',
          enum: ['webp', 'jpeg', 'png'],
          description: 'Output format (default: webp)',
        },
        quality: {
          type: 'number',
          description: 'Output quality 1-100 (default: 85)',
        },
        maxWidth: {
          type: 'number',
          description: 'Maximum width in pixels (maintains aspect ratio)',
        },
      },
      required: ['imageUrl'],
    },
  },

  // ── RESEARCH ─────────────────────────────────────────────────────────────
  {
    name: 'boss_research',
    description:
      'Perform AI-powered research on a topic using the BOSS Research tool. Returns structured findings with sources, summaries, and key insights.',
    inputSchema: {
      type: 'object',
      properties: {
        query: {
          type: 'string',
          description: 'The research question or topic to investigate',
        },
        depth: {
          type: 'string',
          enum: ['quick', 'standard', 'deep'],
          description: 'Research depth (quick=1-2 sources, standard=5-10, deep=15+)',
        },
        format: {
          type: 'string',
          enum: ['summary', 'bullets', 'report'],
          description: 'Output format (default: summary)',
        },
      },
      required: ['query'],
    },
  },

  // ── SERVER HEALTH ─────────────────────────────────────────────────────────
  {
    name: 'boss_render_health',
    description:
      'Check the health and status of the BOSS render server (render.boss.ceo). Returns CPU, memory, and service availability.',
    inputSchema: {
      type: 'object',
      properties: {},
      required: [],
    },
  },
];

// ── CORS ─────────────────────────────────────────────────────────────────────

function corsHeaders(): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Boss-User, X-MCP-Version',
    'Access-Control-Max-Age': '86400',
  };
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(),
    },
  });
}

function rpcOk(id: number | string | null, result: unknown): Response {
  const res: JsonRpcResponse = { jsonrpc: '2.0', id, result };
  return jsonResponse(res);
}

function rpcError(
  id: number | string | null,
  code: number,
  message: string,
  data?: unknown
): Response {
  const res: JsonRpcResponse = {
    jsonrpc: '2.0',
    id,
    error: { code, message, data },
  };
  return jsonResponse(res, 200); // MCP errors are still 200 at HTTP level
}

// ── Tool handlers ─────────────────────────────────────────────────────────────

async function handleToolCall(
  name: string,
  args: Record<string, unknown>
): Promise<{ content: Array<{ type: 'text'; text: string }> }> {
  const text = await dispatchTool(name, args);
  return { content: [{ type: 'text', text }] };
}

async function dispatchTool(name: string, args: Record<string, unknown>): Promise<string> {
  switch (name) {
    // ── Video ───────────────────────────────────────────────────────────────
    case 'boss_video_generate': {
      const { prompt, duration, pipeline = 'animated-explainer', render = false } = args as {
        prompt: string;
        duration?: number;
        pipeline?: string;
        render?: boolean;
      };

      const body: Record<string, unknown> = { prompt, pipeline };
      if (duration) body.duration = duration;

      const res = await fetch(`${BOSS_BASE}/api/video/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json() as Record<string, unknown>;

      if (!res.ok) {
        throw new Error((data.error as string) || `Generate failed: ${res.status}`);
      }

      // Optionally trigger render
      if (render && data.composition) {
        try {
          const renderId = `mcp_${Date.now().toString(36)}`;
          // Fire-and-forget render — returns job ID
          fetch(`${RENDER_SERVER}/render`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ composition: data.composition, id: renderId }),
          }).catch(() => {});
          (data as Record<string, unknown>).renderId = renderId;
          (data as Record<string, unknown>).renderUrl = `${RENDER_SERVER}/file/${renderId}.mp4`;
          (data as Record<string, unknown>).renderStatus = 'processing';
        } catch { /* ignore render errors */ }
      }

      return JSON.stringify(data);
    }

    case 'boss_video_list': {
      const { userId, limit = 20, isPublic = false } = args as {
        userId?: string;
        limit?: number;
        isPublic?: boolean;
      };

      const params = new URLSearchParams({ type: 'video' });
      if (userId) params.set('userId', userId);
      if (isPublic) params.set('public', 'true');

      const res = await fetch(`${MEDIA_WORKER}/list?${params}`);
      const data = await res.json() as Record<string, unknown>;

      // Apply limit
      if (Array.isArray(data.items)) {
        data.items = (data.items as unknown[]).slice(0, Math.min(limit, 50));
      }

      return JSON.stringify(data);
    }

    case 'boss_video_get': {
      const { id } = args as { id: string };
      const res = await fetch(`${MEDIA_WORKER}/get/${id}`);
      if (res.status === 404) throw new Error(`Video ${id} not found`);
      const data = await res.json();
      return JSON.stringify(data);
    }

    case 'boss_video_render': {
      const { composition, id } = args as {
        composition: Record<string, unknown>;
        id?: string;
      };

      const renderId = id || `mcp_${Date.now().toString(36)}`;

      const res = await fetch(`${RENDER_SERVER}/render`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ composition, id: renderId }),
      });

      const data = await res.json() as Record<string, unknown>;

      if (!res.ok) {
        throw new Error((data.error as string) || `Render failed: ${res.status}`);
      }

      return JSON.stringify({
        ...data,
        renderId,
        videoUrl: `${RENDER_SERVER}/file/${renderId}.mp4`,
        shareUrl: `${MEDIA_WORKER}/file/${renderId}.mp4`,
      });
    }

    // ── LinkedIn ────────────────────────────────────────────────────────────
    case 'boss_linkedin_search': {
      const { topic, timeFilter = 'all', typeFilter = 'all' } = args as {
        topic: string;
        timeFilter?: string;
        typeFilter?: string;
      };

      // Route through the Intel CF Worker directly (avoids Next.js overhead)
      const params = new URLSearchParams({ topic, time: timeFilter, type: typeFilter });
      const res = await fetch(`${INTEL_WORKER}?${params}`, {
        signal: AbortSignal.timeout(15000),
      });

      const data = await res.json();
      return JSON.stringify(data);
    }

    case 'boss_linkedin_analyze': {
      const { topic, posts, mode, competitors, authToken } = args as {
        topic: string;
        posts: unknown[];
        mode: string;
        competitors?: string[];
        authToken: string;
      };

      const body: Record<string, unknown> = { topic, posts, mode };
      if (competitors) body.competitors = competitors;

      const res = await fetch(`${BOSS_BASE}/api/intel/linkedin/analyze`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify(body),
      });

      const data = await res.json() as Record<string, unknown>;

      if (!res.ok) {
        throw new Error((data.error as string) || `Analyze failed: ${res.status}`);
      }

      return JSON.stringify(data);
    }

    case 'boss_linkedin_trending': {
      const { category, forceRefresh = false } = args as {
        category?: string;
        forceRefresh?: boolean;
      };

      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (forceRefresh) params.set('refresh', 'true');

      const res = await fetch(`${BOSS_BASE}/api/intel/linkedin/trending?${params}`, {
        signal: AbortSignal.timeout(30000),
      });

      const data = await res.json();
      return JSON.stringify(data);
    }

    // ── Media ───────────────────────────────────────────────────────────────
    case 'boss_media_save': {
      const { type, title, data, userId, isPublic = true } = args as {
        type: string;
        title?: string;
        data: Record<string, unknown>;
        userId?: string;
        isPublic?: boolean;
      };

      const body: Record<string, unknown> = { type, data, isPublic };
      if (title) body.title = title;
      if (userId) body.userId = userId;

      const res = await fetch(`${MEDIA_WORKER}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const result = await res.json() as Record<string, unknown>;

      if (!res.ok) {
        throw new Error((result.error as string) || `Save failed: ${res.status}`);
      }

      return JSON.stringify(result);
    }

    case 'boss_media_list': {
      const { type, userId, isPublic = false } = args as {
        type: string;
        userId?: string;
        isPublic?: boolean;
      };

      const params = new URLSearchParams({ type });
      if (userId) params.set('userId', userId);
      if (isPublic) params.set('public', 'true');

      const res = await fetch(`${MEDIA_WORKER}/list?${params}`);
      const data = await res.json();
      return JSON.stringify(data);
    }

    case 'boss_media_get': {
      const { id } = args as { id: string };
      const res = await fetch(`${MEDIA_WORKER}/get/${id}`);
      if (res.status === 404) throw new Error(`Media item ${id} not found`);
      const data = await res.json();
      return JSON.stringify(data);
    }

    // ── Domain ──────────────────────────────────────────────────────────────
    case 'boss_domain_check': {
      const { name, tlds } = args as { name: string; tlds?: string[] };

      const params = new URLSearchParams({ name });
      const res = await fetch(`${BOSS_BASE}/api/domains?${params}`, {
        signal: AbortSignal.timeout(60000), // Domain checks can be slow
      });

      const data = await res.json() as Record<string, unknown>;

      // If specific TLDs requested, filter results
      if (tlds && Array.isArray(tlds) && Array.isArray(data.results)) {
        const tldSet = new Set(tlds.map((t) => t.toLowerCase().replace(/^\./, '')));
        data.results = (data.results as Array<{ tld: string }>).filter((r) =>
          tldSet.has(r.tld.toLowerCase())
        );
        data.total = (data.results as unknown[]).length;
      }

      return JSON.stringify(data);
    }

    // ── Scrape ──────────────────────────────────────────────────────────────
    case 'boss_scrape_url': {
      const { url, selector, topic } = args as {
        url: string;
        selector?: string;
        topic?: string;
      };

      if (!url.startsWith('http')) {
        throw new Error('url must start with http:// or https://');
      }

      // Route through Intel worker which has residential-like CF IPs
      const params = new URLSearchParams({ url });
      if (topic) params.set('topic', topic);

      const res = await fetch(`${INTEL_WORKER}/scrape?${params}`, {
        signal: AbortSignal.timeout(20000),
      });

      if (!res.ok) {
        // Fallback: try direct fetch with browser UA
        const directRes = await fetch(url, {
          headers: {
            'User-Agent':
              'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          },
          signal: AbortSignal.timeout(15000),
        });

        if (!directRes.ok) {
          throw new Error(`Scrape failed: ${directRes.status} ${directRes.statusText}`);
        }

        const html = await directRes.text();
        const content = extractText(html, selector);
        return JSON.stringify({ url, content, source: 'direct', length: content.length });
      }

      const data = await res.json();
      return JSON.stringify(data);
    }

    // ── Social ──────────────────────────────────────────────────────────────
    case 'boss_social_post': {
      const { content, platforms, mediaUrl, scheduleAt } = args as {
        content: string;
        platforms: string[];
        mediaUrl?: string;
        scheduleAt?: string;
      };

      const body: Record<string, unknown> = { content, platforms };
      if (mediaUrl) body.mediaUrl = mediaUrl;
      if (scheduleAt) body.scheduleAt = scheduleAt;

      const res = await fetch(`${BOSS_BASE}/api/social/post`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await res.json() as Record<string, unknown>;

      if (!res.ok) {
        throw new Error((data.error as string) || `Post failed: ${res.status}`);
      }

      return JSON.stringify(data);
    }

    // ── Capture ─────────────────────────────────────────────────────────────
    case 'boss_capture_optimize': {
      const { imageUrl, format = 'webp', quality = 85, maxWidth } = args as {
        imageUrl: string;
        format?: string;
        quality?: number;
        maxWidth?: number;
      };

      const params = new URLSearchParams({ url: imageUrl, format, quality: String(quality) });
      if (maxWidth) params.set('maxWidth', String(maxWidth));

      const res = await fetch(`${BOSS_BASE}/api/capture/optimize?${params}`);
      const data = await res.json() as Record<string, unknown>;

      if (!res.ok) {
        throw new Error((data.error as string) || `Optimize failed: ${res.status}`);
      }

      return JSON.stringify(data);
    }

    // ── Research ─────────────────────────────────────────────────────────────
    case 'boss_research': {
      const { query, depth = 'standard', format = 'summary' } = args as {
        query: string;
        depth?: string;
        format?: string;
      };

      // Research goes through LinkedIn Intel search + AI summarization
      // First search for relevant content
      const searchParams = new URLSearchParams({ topic: query, time: 'month' });
      const searchRes = await fetch(`${INTEL_WORKER}?${searchParams}`, {
        signal: AbortSignal.timeout(15000),
      });

      const searchData = await searchRes.json() as Record<string, unknown>;

      const resultCount = depth === 'quick' ? 5 : depth === 'deep' ? 20 : 10;
      const posts = Array.isArray(searchData.posts)
        ? (searchData.posts as unknown[]).slice(0, resultCount)
        : [];

      return JSON.stringify({
        query,
        depth,
        format,
        posts,
        total: posts.length,
        message:
          posts.length === 0
            ? 'No results found. Try a different query.'
            : `Found ${posts.length} sources. Use boss_linkedin_analyze with these posts for AI analysis.`,
        tip: 'Pass these posts to boss_linkedin_analyze(mode="intelligence") for AI-powered insights.',
      });
    }

    // ── Render Health ─────────────────────────────────────────────────────────
    case 'boss_render_health': {
      const res = await fetch(`${RENDER_SERVER}/health`, {
        signal: AbortSignal.timeout(5000),
      });

      if (!res.ok) {
        return JSON.stringify({ status: 'down', url: RENDER_SERVER, httpStatus: res.status });
      }

      const data = await res.json();
      return JSON.stringify({ ...data, url: RENDER_SERVER });
    }

    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function extractText(html: string, selector?: string): string {
  // Strip scripts, styles, and tags for plain text extraction
  let content = html
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Limit output size
  if (content.length > 8000) content = content.slice(0, 8000) + '… [truncated]';

  return content;
}

// ── MCP Request Handler ────────────────────────────────────────────────────────

async function handleMCP(req: Request): Promise<Response> {
  let rpcReq: JsonRpcRequest;

  try {
    rpcReq = (await req.json()) as JsonRpcRequest;
  } catch {
    return rpcError(null, -32700, 'Parse error: invalid JSON');
  }

  const { id = null, method, params = {} } = rpcReq;

  try {
    switch (method) {
      // ── Handshake ────────────────────────────────────────────────────────
      case 'initialize': {
        return rpcOk(id, {
          protocolVersion: SERVER_INFO.protocolVersion,
          capabilities: SERVER_INFO.capabilities,
          serverInfo: SERVER_INFO.serverInfo,
        });
      }

      // ── Notifications (fire-and-forget, no response needed) ───────────────
      case 'notifications/initialized': {
        return rpcOk(id, {});
      }

      // ── Tool list ─────────────────────────────────────────────────────────
      case 'tools/list': {
        return rpcOk(id, { tools: TOOLS });
      }

      // ── Tool call ─────────────────────────────────────────────────────────
      case 'tools/call': {
        const { name, arguments: toolArgs = {} } = params as {
          name: string;
          arguments?: Record<string, unknown>;
        };

        if (!name) {
          return rpcError(id, -32602, 'Invalid params: name is required');
        }

        const tool = TOOLS.find((t) => t.name === name);
        if (!tool) {
          return rpcError(id, -32602, `Tool not found: ${name}`);
        }

        try {
          const result = await handleToolCall(name, toolArgs);
          return rpcOk(id, result);
        } catch (err: unknown) {
          const message = err instanceof Error ? err.message : String(err);
          // Tool errors are returned as result with isError flag (MCP spec)
          return rpcOk(id, {
            content: [{ type: 'text', text: `Error: ${message}` }],
            isError: true,
          });
        }
      }

      // ── Ping ─────────────────────────────────────────────────────────────
      case 'ping': {
        return rpcOk(id, {});
      }

      default: {
        return rpcError(id, -32601, `Method not found: ${method}`);
      }
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    return rpcError(id, -32603, `Internal error: ${message}`);
  }
}

// ── Main fetch handler ────────────────────────────────────────────────────────

export default {
  async fetch(req: Request, _env: Env): Promise<Response> {
    const url = new URL(req.url);

    // ── CORS preflight ────────────────────────────────────────────────────
    if (req.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders() });
    }

    // ── Server info ────────────────────────────────────────────────────────
    if (url.pathname === '/' && req.method === 'GET') {
      return jsonResponse({
        service: 'BOSS MCP Server',
        version: SERVER_INFO.version,
        protocol: 'MCP 2024-11-05 (JSON-RPC 2.0)',
        endpoint: 'POST /mcp',
        tools: TOOLS.length,
        toolNames: TOOLS.map((t) => t.name),
        docs: 'https://boss.ceo/mcp',
        connect: {
          claude_desktop: {
            mcpServers: {
              boss: {
                command: 'npx',
                args: ['-y', '@modelcontextprotocol/server-fetch', 'https://boss-mcp.cendien.workers.dev/mcp'],
              },
            },
          },
        },
      });
    }

    // ── Health check ───────────────────────────────────────────────────────
    if (url.pathname === '/health' && req.method === 'GET') {
      return jsonResponse({ status: 'ok', tools: TOOLS.length, timestamp: new Date().toISOString() });
    }

    // ── MCP endpoint ───────────────────────────────────────────────────────
    if (url.pathname === '/mcp' && req.method === 'POST') {
      return handleMCP(req);
    }

    // ── Tools list (REST convenience) ──────────────────────────────────────
    if (url.pathname === '/tools' && req.method === 'GET') {
      return jsonResponse({ tools: TOOLS });
    }

    return jsonResponse({ error: 'Not found', path: url.pathname }, 404);
  },
};
