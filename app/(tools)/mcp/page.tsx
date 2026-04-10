'use client';

import { useState } from 'react';
import { Button, Input, Badge } from '@/components/ui';
import { Copy01, Check, SearchSm } from '@untitledui/icons';

const MCP_ENDPOINT = 'https://boss-mcp.cendien.workers.dev/mcp';

const TOOLS = [
  {
    name: 'boss_video_generate',
    category: 'Video',
    description: 'Generate an AI video composition from a text prompt.',
    inputs: 'prompt (required), duration, pipeline, render',
    output: '{ composition, status, duration, pipeline }',
    example: '{ "prompt": "3-scene explainer about AI agents", "pipeline": "animated-explainer" }',
  },
  {
    name: 'boss_video_list',
    category: 'Video',
    description: 'List saved video compositions from BOSS Media storage.',
    inputs: 'userId, limit, isPublic',
    output: '{ items[], total }',
    example: '{ "isPublic": true, "limit": 10 }',
  },
  {
    name: 'boss_video_get',
    category: 'Video',
    description: 'Get full composition details of a saved video by ID.',
    inputs: 'id (required)',
    output: '{ id, type, title, data, createdAt }',
    example: '{ "id": "k9f3x2ab" }',
  },
  {
    name: 'boss_video_render',
    category: 'Video',
    description: 'Submit a composition to render.boss.ceo for MP4 output using FFmpeg + TTS narration.',
    inputs: 'composition (required), id',
    output: '{ renderId, videoUrl, shareUrl }',
    example: '{ "composition": { "scenes": [...], "title": "My Video" } }',
  },
  {
    name: 'boss_linkedin_search',
    category: 'LinkedIn Intel',
    description: 'Search LinkedIn for posts and articles on any topic.',
    inputs: 'topic (required), timeFilter, typeFilter',
    output: '{ posts[], total, topic }',
    example: '{ "topic": "AI Agents", "timeFilter": "week" }',
  },
  {
    name: 'boss_linkedin_analyze',
    category: 'LinkedIn Intel',
    description: 'AI-analyze LinkedIn posts for intelligence, competitive insights, or lead extraction.',
    inputs: 'topic (required), posts[] (required), mode (required), authToken (required), competitors',
    output: '{ analysis, mode }',
    example: '{ "topic": "AI", "posts": [...], "mode": "intelligence", "authToken": "..." }',
  },
  {
    name: 'boss_linkedin_trending',
    category: 'LinkedIn Intel',
    description: 'Get trending LinkedIn topics ranked by post volume.',
    inputs: 'category, forceRefresh',
    output: '{ trending[], categories[], personalized[] }',
    example: '{ "category": "AI/Tech" }',
  },
  {
    name: 'boss_media_save',
    category: 'Media Storage',
    description: 'Save a JSON composition or metadata to BOSS Media (Cloudflare KV).',
    inputs: 'type (required), data (required), title, userId, isPublic',
    output: '{ ok, id, title, type }',
    example: '{ "type": "video", "title": "My Draft", "data": { ... } }',
  },
  {
    name: 'boss_media_list',
    category: 'Media Storage',
    description: 'List saved media items by type and user.',
    inputs: 'type (required), userId, isPublic',
    output: '{ items[], total }',
    example: '{ "type": "video", "isPublic": true }',
  },
  {
    name: 'boss_media_get',
    category: 'Media Storage',
    description: 'Retrieve a saved media item by ID.',
    inputs: 'id (required)',
    output: '{ id, type, title, data, fileKey, createdAt }',
    example: '{ "id": "m7x9yz" }',
  },
  {
    name: 'boss_domain_check',
    category: 'Domains',
    description: 'Check domain name availability across 100+ TLDs using RDAP + DNS.',
    inputs: 'name (required), tlds',
    output: '{ name, results[], total }',
    example: '{ "name": "mybrand", "tlds": ["com", "io", "ai"] }',
  },
  {
    name: 'boss_scrape_url',
    category: 'Web Scraping',
    description: 'Scrape a URL and extract text content. Routes through CF Worker to avoid blocks.',
    inputs: 'url (required), selector, topic',
    output: '{ url, content, source, length }',
    example: '{ "url": "https://example.com/article" }',
  },
  {
    name: 'boss_social_post',
    category: 'Social',
    description: 'Queue or publish a post to Twitter/X, LinkedIn, Facebook, or Instagram.',
    inputs: 'content (required), platforms[] (required), mediaUrl, scheduleAt',
    output: '{ postId, status, message }',
    example: '{ "content": "Hello world!", "platforms": ["twitter", "linkedin"] }',
  },
  {
    name: 'boss_research',
    category: 'Research',
    description: 'Search for content and sources on any topic as a research starting point.',
    inputs: 'query (required), depth, format',
    output: '{ query, posts[], total, tip }',
    example: '{ "query": "quantum computing for business", "depth": "standard" }',
  },
  {
    name: 'boss_render_health',
    category: 'Utility',
    description: 'Check the status of the BOSS render server.',
    inputs: '(none)',
    output: '{ status, cpu, mem, piper, url }',
    example: '{}',
  },
];

const CATEGORY_BADGE_COLORS: Record<string, 'purple' | 'blue' | 'orange' | 'success' | 'warning' | 'pink' | 'teal' | 'gray'> = {
  'Video': 'purple',
  'LinkedIn Intel': 'blue',
  'Media Storage': 'orange',
  'Domains': 'success',
  'Web Scraping': 'warning',
  'Social': 'pink',
  'Research': 'teal',
  'Utility': 'gray',
};

const CLAUDE_DESKTOP_CONFIG = `{
  "mcpServers": {
    "boss": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-fetch",
        "${MCP_ENDPOINT}"
      ]
    }
  }
}`;

const PYTHON_EXAMPLE = `import asyncio
from mcp import ClientSession
from mcp.client.http import http_client

async def main():
    async with http_client("${MCP_ENDPOINT}") as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()

            # Generate a video
            result = await session.call_tool(
                "boss_video_generate",
                arguments={
                    "prompt": "Three-scene explainer about AI agents",
                    "pipeline": "animated-explainer",
                }
            )
            print(result.content[0].text)

            # Search LinkedIn
            result = await session.call_tool(
                "boss_linkedin_search",
                arguments={"topic": "AI Agents", "timeFilter": "week"}
            )
            print(result.content[0].text)

asyncio.run(main())`;

const JSONRPC_EXAMPLE = `// 1. Initialize
POST ${MCP_ENDPOINT}
{
  "jsonrpc": "2.0", "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2024-11-05",
    "clientInfo": { "name": "my-app", "version": "1.0.0" },
    "capabilities": {}
  }
}

// 2. List tools
{ "jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {} }

// 3. Call a tool
{
  "jsonrpc": "2.0", "id": 3,
  "method": "tools/call",
  "params": {
    "name": "boss_video_generate",
    "arguments": {
      "prompt": "Pitch deck explainer for AI-powered CRM",
      "pipeline": "animated-explainer"
    }
  }
}`;

export default function MCPPage() {
  const [copied, setCopied] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'claude' | 'python' | 'jsonrpc'>('claude');
  const [filter, setFilter] = useState('');

  function copy(text: string, key: string) {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(key);
      setTimeout(() => setCopied(null), 2000);
    });
  }

  const filteredTools = TOOLS.filter(
    (t) =>
      !filter ||
      t.name.toLowerCase().includes(filter.toLowerCase()) ||
      t.category.toLowerCase().includes(filter.toLowerCase()) ||
      t.description.toLowerCase().includes(filter.toLowerCase())
  );

  const categories = [...new Set(TOOLS.map((t) => t.category))];
  const filteredCategories = categories.filter((c) =>
    filteredTools.some((t) => t.category === c)
  );

  const tabCode = activeTab === 'claude'
    ? CLAUDE_DESKTOP_CONFIG
    : activeTab === 'python'
    ? PYTHON_EXAMPLE
    : JSONRPC_EXAMPLE;

  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-10">
      {/* Header */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🔌</span>
          <h1 className="text-2xl font-bold tracking-tight text-gray-900">BOSS MCP Server</h1>
          <Badge color="teal" size="sm">{TOOLS.length} tools</Badge>
        </div>
        <p className="text-gray-500 text-sm leading-relaxed max-w-2xl">
          The BOSS MCP Server exposes every BOSS tool as callable functions for AI agents. Connect Claude Desktop, GPT-4, or any MCP-compatible LLM and let it generate videos, search LinkedIn, check domains, post to social, and more — autonomously.
        </p>
        <div className="flex items-center gap-3 flex-wrap">
          <a
            href={`https://boss-mcp.cendien.workers.dev`}
            target="_blank"
            rel="noopener"
            className="inline-flex items-center gap-1.5 text-xs font-mono bg-gray-900 text-white px-3 py-1.5 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <span className="text-gray-400">POST</span>
            <span>{MCP_ENDPOINT}</span>
          </a>
          <Button
            onClick={() => copy(MCP_ENDPOINT, 'endpoint')}
            color="link-gray"
            size="xs"
            iconLeading={copied === 'endpoint' ? Check : Copy01}
          >
            {copied === 'endpoint' ? 'Copied!' : 'Copy URL'}
          </Button>
        </div>
      </div>

      {/* What is MCP */}
      <section className="bg-gradient-to-br from-[#5DCAA5]/5 to-transparent border border-[#5DCAA5]/20 rounded-xl p-5 space-y-2">
        <h2 className="text-sm font-bold text-gray-900">What is MCP?</h2>
        <p className="text-sm text-gray-600 leading-relaxed">
          Model Context Protocol (MCP) is an open standard from Anthropic that lets AI assistants discover and call external tools as structured function calls — with full type schemas, descriptions, and error handling. Any MCP-compatible AI (Claude, GPT-4, Gemini, local models via LM Studio) can connect to this server and use BOSS tools autonomously, without you writing any integration code.
        </p>
      </section>

      {/* Quick Connect */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-gray-900">Quick Connect</h2>

        {/* Tab bar */}
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg w-fit">
          {(['claude', 'python', 'jsonrpc'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`text-xs font-semibold px-3 py-1.5 rounded-md transition-all ${
                activeTab === tab
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {tab === 'claude' ? 'Claude Desktop' : tab === 'python' ? 'Python' : 'JSON-RPC'}
            </button>
          ))}
        </div>

        {/* Code block */}
        <div className="relative bg-gray-950 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
            <span className="text-xs text-gray-500 font-mono">
              {activeTab === 'claude'
                ? '~/Library/Application Support/Claude/claude_desktop_config.json'
                : activeTab === 'python'
                ? 'pip install mcp — then:'
                : 'POST /mcp — JSON-RPC 2.0'}
            </span>
            <Button
              onClick={() => copy(tabCode, 'code')}
              color="link-gray"
              size="xs"
              iconLeading={copied === 'code' ? Check : Copy01}
            >
              {copied === 'code' ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <pre className="p-4 text-xs text-gray-300 font-mono overflow-x-auto leading-relaxed">
            {tabCode}
          </pre>
        </div>

        {activeTab === 'claude' && (
          <p className="text-xs text-gray-500">
            After saving the config, restart Claude Desktop. You will see BOSS tools in the tool picker (hammer icon in the conversation). Try: &ldquo;Generate a 60-second explainer video about AI agents.&rdquo;
          </p>
        )}
        {activeTab === 'python' && (
          <p className="text-xs text-gray-500">
            Install: <code className="bg-gray-100 px-1 rounded">pip install mcp</code> — the official Python MCP client library from Anthropic.
          </p>
        )}
      </section>

      {/* Tool list */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-base font-bold text-gray-900">
            All Tools <span className="text-gray-400 font-normal text-sm">({TOOLS.length})</span>
          </h2>
          <Input
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filter tools..."
            icon={SearchSm}
            size="sm"
            wrapperClassName="w-48"
          />
        </div>

        {filteredCategories.map((category) => (
          <div key={category} className="space-y-2">
            <div className="flex items-center gap-2">
              <Badge color={CATEGORY_BADGE_COLORS[category] || 'gray'} size="sm">
                {category}
              </Badge>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            <div className="space-y-2">
              {filteredTools
                .filter((t) => t.category === category)
                .map((tool) => (
                  <ToolCard
                    key={tool.name}
                    tool={tool}
                    onCopyExample={() => copy(tool.example, tool.name)}
                    copied={copied === tool.name}
                  />
                ))}
            </div>
          </div>
        ))}
      </section>

      {/* Architecture */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-gray-900">Architecture</h2>
        <div className="bg-gray-950 rounded-xl p-5 font-mono text-xs text-gray-400 leading-relaxed overflow-x-auto">
          <pre>{`Claude Desktop / GPT / any MCP-compatible LLM
         │
         │  JSON-RPC 2.0  (POST /mcp)
         ▼
boss-mcp.cendien.workers.dev        (this Cloudflare Worker)
         │
         ├── boss.ceo/api/video/*             Next.js — video generation + scene AI
         ├── boss.ceo/api/intel/linkedin/*    Next.js — LinkedIn analysis (AI-powered)
         ├── boss.ceo/api/domains             Next.js — RDAP + DNS domain check
         ├── boss.ceo/api/social/post         Next.js — social media posting
         ├── boss-intel-search.cendien.workers.dev   CF Worker — LinkedIn search
         ├── boss-media.cendien.workers.dev           CF Worker — R2 + KV storage
         └── render.boss.ceo                  Render.com — FFmpeg + TTS rendering`}</pre>
        </div>
      </section>

      {/* Deploy */}
      <section className="space-y-3">
        <h2 className="text-base font-bold text-gray-900">Self-Deploy</h2>
        <p className="text-xs text-gray-500">
          The MCP server is a Cloudflare Worker in the BOSS repo at{' '}
          <code className="bg-gray-100 px-1 rounded">workers/boss-mcp/</code>. Deploy your own instance:
        </p>
        <div className="relative bg-gray-950 rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 border-b border-white/10">
            <span className="text-xs text-gray-500 font-mono">terminal</span>
            <Button
              onClick={() => copy('cd workers/boss-mcp && wrangler deploy', 'deploy')}
              color="link-gray"
              size="xs"
              iconLeading={copied === 'deploy' ? Check : Copy01}
            >
              {copied === 'deploy' ? 'Copied' : 'Copy'}
            </Button>
          </div>
          <pre className="p-4 text-xs text-gray-300 font-mono">
            <span className="text-gray-500">$ </span>cd workers/boss-mcp{'\n'}
            <span className="text-gray-500">$ </span>wrangler deploy
          </pre>
        </div>
      </section>

      {/* Footer note */}
      <div className="text-xs text-gray-400 border-t border-gray-100 pt-6">
        The BOSS MCP Server is part of{' '}
        <a href="https://boss.ceo" className="text-[#5DCAA5] hover:underline">
          boss.ceo
        </a>{' '}
        by{' '}
        <a href="https://cintrico.com" className="text-[#5DCAA5] hover:underline">
          Cintrico
        </a>
        . Endpoint:{' '}
        <code className="bg-gray-100 px-1 rounded">{MCP_ENDPOINT}</code>
      </div>
    </div>
  );
}

function ToolCard({
  tool,
  onCopyExample,
  copied,
}: {
  tool: (typeof TOOLS)[0];
  onCopyExample: () => void;
  copied: boolean;
}) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="border border-gray-100 rounded-xl bg-white hover:border-gray-200 transition-colors overflow-hidden">
      <button
        className="w-full text-left flex items-start justify-between gap-3 p-4"
        onClick={() => setExpanded((v) => !v)}
      >
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <code className="text-xs font-bold text-gray-900 font-mono">{tool.name}</code>
          </div>
          <p className="text-xs text-gray-500 mt-0.5 leading-relaxed">{tool.description}</p>
        </div>
        <span className="text-gray-300 text-xs mt-0.5 shrink-0">{expanded ? '▲' : '▼'}</span>
      </button>

      {expanded && (
        <div className="px-4 pb-4 space-y-3 border-t border-gray-50 pt-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div>
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Inputs
              </div>
              <div className="text-gray-600 font-mono leading-relaxed">{tool.inputs}</div>
            </div>
            <div>
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
                Output
              </div>
              <div className="text-gray-600 font-mono leading-relaxed">{tool.output}</div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">
                Example arguments
              </div>
              <Button
                onClick={onCopyExample}
                color="link-gray"
                size="xs"
                iconLeading={copied ? Check : Copy01}
              >
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <pre className="bg-gray-50 rounded-lg p-3 text-xs font-mono text-gray-700 overflow-x-auto">
              {tool.example}
            </pre>
          </div>

          <div className="text-[10px] text-gray-400">
            Call via:{' '}
            <code className="bg-gray-100 px-1 rounded">
              {`{ "method": "tools/call", "params": { "name": "${tool.name}", "arguments": ${tool.example} } }`}
            </code>
          </div>
        </div>
      )}
    </div>
  );
}
