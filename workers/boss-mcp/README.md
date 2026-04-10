# BOSS MCP Server

MCP (Model Context Protocol) is an open standard from Anthropic that lets AI assistants like Claude, GPT-4, and any compatible LLM call external tools as structured function calls. The BOSS MCP Server exposes every major BOSS tool — video generation, LinkedIn intelligence, domain checking, media storage, social posting, and more — as callable MCP tools.

## Endpoint

```
https://boss-mcp.cendien.workers.dev/mcp
```

## Deploy

```bash
cd workers/boss-mcp
wrangler deploy
```

Requires Wrangler CLI (`npm install -g wrangler`) and a Cloudflare account logged in.

## Available Tools (14)

| Tool | Description |
|------|-------------|
| `boss_video_generate` | Generate AI video composition from a prompt |
| `boss_video_list` | List saved video compositions |
| `boss_video_get` | Get full composition details by ID |
| `boss_video_render` | Submit composition to render server for MP4 output |
| `boss_linkedin_search` | Search LinkedIn posts on any topic |
| `boss_linkedin_analyze` | AI-analyze LinkedIn posts (intelligence / competitive / leads) |
| `boss_linkedin_trending` | Get trending LinkedIn topics by category |
| `boss_media_save` | Save JSON data to BOSS Media (Cloudflare KV) |
| `boss_media_list` | List media items by type and user |
| `boss_media_get` | Retrieve a media item by ID |
| `boss_domain_check` | Check domain availability across 100+ TLDs |
| `boss_scrape_url` | Scrape a URL and extract text content |
| `boss_social_post` | Queue or publish a social media post |
| `boss_research` | Perform AI-powered research on a topic |
| `boss_render_health` | Check render server status |

## Use from Claude Desktop

Add to your `claude_desktop_config.json` (usually `~/Library/Application Support/Claude/claude_desktop_config.json` on macOS):

```json
{
  "mcpServers": {
    "boss": {
      "command": "npx",
      "args": [
        "-y",
        "@modelcontextprotocol/server-fetch",
        "https://boss-mcp.cendien.workers.dev/mcp"
      ]
    }
  }
}
```

Restart Claude Desktop. You'll see BOSS tools in the tool picker (hammer icon).

### Example prompts in Claude Desktop

```
Generate a 60-second explainer video about AI agents in enterprise.

Search LinkedIn for "AI Agents" posts from this week and analyze for competitive intelligence.

Check if "mybrand" is available as a .com, .ai, and .io domain.

Post "Excited to launch our new AI tool!" to LinkedIn and Twitter.
```

## Use from Python (mcp client)

```python
import asyncio
from mcp import ClientSession
from mcp.client.http import http_client

async def main():
    async with http_client("https://boss-mcp.cendien.workers.dev/mcp") as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()

            # List available tools
            tools = await session.list_tools()
            for tool in tools.tools:
                print(f"- {tool.name}: {tool.description}")

            # Generate a video
            result = await session.call_tool(
                "boss_video_generate",
                arguments={
                    "prompt": "A 3-scene explainer about quantum computing for business leaders",
                    "pipeline": "animated-explainer",
                    "duration": 60
                }
            )
            print(result.content[0].text)

            # Search LinkedIn
            result = await session.call_tool(
                "boss_linkedin_search",
                arguments={"topic": "AI Agents", "timeFilter": "week"}
            )
            print(result.content[0].text)

            # Check domains
            result = await session.call_tool(
                "boss_domain_check",
                arguments={"name": "mybrand", "tlds": ["com", "io", "ai"]}
            )
            print(result.content[0].text)

asyncio.run(main())
```

Install: `pip install mcp`

## Use from Node.js

```typescript
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

const transport = new StreamableHTTPClientTransport(
  new URL("https://boss-mcp.cendien.workers.dev/mcp")
);

const client = new Client({ name: "my-app", version: "1.0.0" });
await client.connect(transport);

// Generate a video
const result = await client.callTool("boss_video_generate", {
  prompt: "Product demo for a project management SaaS tool",
  pipeline: "product-demo",
});

console.log(JSON.parse(result.content[0].text));
```

## JSON-RPC Protocol

All calls go to `POST /mcp` with `Content-Type: application/json`.

### Handshake

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "initialize",
  "params": {
    "protocolVersion": "2024-11-05",
    "clientInfo": { "name": "my-client", "version": "1.0.0" },
    "capabilities": {}
  }
}
```

### List Tools

```json
{ "jsonrpc": "2.0", "id": 2, "method": "tools/list", "params": {} }
```

### Call a Tool

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "method": "tools/call",
  "params": {
    "name": "boss_video_generate",
    "arguments": {
      "prompt": "Three-scene pitch deck about AI-powered CRM",
      "pipeline": "animated-explainer"
    }
  }
}
```

Response:

```json
{
  "jsonrpc": "2.0",
  "id": 3,
  "result": {
    "content": [
      {
        "type": "text",
        "text": "{\"composition\":{...},\"status\":\"ready\",\"duration\":45}"
      }
    ]
  }
}
```

## Convenience Endpoints

- `GET /` — Server info + tool list + Claude Desktop config snippet
- `GET /tools` — REST tool list
- `GET /health` — Health check

## Architecture

```
Claude Desktop / GPT / any LLM
         │
         │ JSON-RPC 2.0
         ▼
boss-mcp.cendien.workers.dev  (this Cloudflare Worker)
         │
         ├── boss.ceo/api/video/*     (Next.js — video generation)
         ├── boss.ceo/api/intel/*     (Next.js — LinkedIn analyze)
         ├── boss.ceo/api/domains     (Next.js — RDAP domain check)
         ├── boss.ceo/api/social/post (Next.js — social posting)
         ├── boss-intel-search.cendien.workers.dev  (CF Worker — LinkedIn search)
         ├── boss-media.cendien.workers.dev          (CF Worker — R2/KV storage)
         └── render.boss.ceo          (Render.com — FFmpeg video render)
```
