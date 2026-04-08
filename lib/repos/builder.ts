/**
 * BOSS Repos — Auto-Builder
 * Generates tool page code from pipeline repos
 *
 * Flow:
 *   1. Pipeline repo reaches "Configured" stage
 *   2. AI generates a complete Next.js page component
 *   3. User previews the generated code
 *   4. Code is written to app/(tools)/{name}/page.tsx
 *   5. Added to dock layout + homepage
 *   6. Deploy via Vercel
 */

import { supabase } from '@/lib/supabase';
import { COMPONENT_SPECS, installComponent, type ComponentType, type InstalledComponent, type ComponentFile } from './registry';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export interface BuildSpec {
  appName: string;          // "BOSS Capture"
  routeName: string;        // "capture"
  componentType: ComponentType; // "app" | "skill" | "agent" | etc.
  repoName: string;         // "CapSoftware/Cap"
  repoUrl: string;          // "https://github.com/CapSoftware/Cap"
  description: string;      // what the app does
  targetStudio: string;     // "Motion"
  features: string[];       // key features
  techStack: string;        // "React, TypeScript"
  isIframe: boolean;        // embed external app vs native code
  iframeUrl?: string;       // if iframe, the URL to embed
}

export interface BuildResult {
  pageCode: string;         // the main generated code (page.tsx or lib module)
  dockEntry: string;        // dock config line (apps only)
  homepageEntry: string;    // homepage tools array entry (apps only)
  routeName: string;
  appName: string;
  componentType: ComponentType;
  migration?: string;       // SQL migration if tables needed
  apiRoutes?: string;       // API route code if backend needed
  needsDB: boolean;         // whether this app needs database tables
  files: { path: string; code: string; type: string }[];  // all generated files
  documentation: string;    // auto-generated README/docs
}

/**
 * Generate a complete tool page from a build spec using AI
 */
export async function generateToolPage(spec: BuildSpec): Promise<BuildResult> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session) throw new Error('Not authenticated');

  const compSpec = COMPONENT_SPECS[spec.componentType] || COMPONENT_SPECS.app;

  const prompt = `${compSpec.prompt}

APP DETAILS:
- Name: ${spec.appName}
- Route: /app/(tools)/${spec.routeName}/page.tsx
- Based on: ${spec.repoName} (${spec.repoUrl})
- Description: ${spec.description}
- Target Studio: ${spec.targetStudio}
- Features: ${spec.features.join(', ')}
- Tech: ${spec.techStack}
${spec.isIframe ? `- Mode: iframe embed → ${spec.iframeUrl}` : '- Mode: native React component'}

REQUIREMENTS:
- 'use client' directive at top
- Export default function component
- Tailwind CSS only (no CSS modules, no inline styles)
- BOSS design system: bg-[#FAFAF8], text-[#1a1a1a], accent #5DCAA5, font DM Sans
- Must fill the parent container (h-full overflow-auto)
- Include empty state with icon + description
- Responsive (mobile-first)
- No external dependencies beyond React + existing BOSS libs
${spec.isIframe ? `
- Render an iframe to ${spec.iframeUrl} that fills the container
- Add a minimal toolbar above with app name and useful actions
` : `
- Build a fully functional UI that demonstrates the core feature
- Include realistic demo data/content
- Add interactivity (state, handlers)
`}

Return ONLY the TSX code. No markdown fences. No explanation.
Start with 'use client'; and end with the closing brace of the export.`;

  const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
    body: JSON.stringify({
      provider: 'anthropic', app: 'builder',
      model: 'claude-sonnet-4-20250514', max_tokens: 8000,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  const data = await res.json();
  let pageCode = data.content?.[0]?.text || '';

  // Clean markdown fences if present
  pageCode = pageCode.replace(/^```\w*\n?/gm, '').replace(/\n?```$/gm, '').trim();

  // Determine if this app needs database tables
  const needsDB = !!(spec.description + spec.features.join(' ')).match(/save|store|persist|crud|database|user data|history|bookmark|list|collection|account|profile|upload|share/i);

  // Generate migration + API routes if needed
  let migration: string | undefined;
  let apiRoutes: string | undefined;

  if (needsDB) {
    const migRes = await fetch(SB_URL + '/functions/v1/boss-proxy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
      body: JSON.stringify({
        provider: 'anthropic', app: 'builder',
        model: 'claude-sonnet-4-20250514', max_tokens: 3000,
        messages: [{ role: 'user', content: `Generate a Supabase SQL migration for a BOSS app.

App: ${spec.appName}
Description: ${spec.description}
Features: ${spec.features.join(', ')}

Requirements:
- Use the existing boss_projects table when possible (app='${spec.routeName}', content JSONB)
- Only create NEW tables if the app genuinely needs its own schema (complex relations, heavy queries)
- If using boss_projects, just show the content JSONB structure as a comment
- All tables need RLS policies (auth.uid() = user_id)
- Include indexes for common queries
- Use gen_random_uuid() for IDs
- Include created_at, updated_at timestamps

Return ONLY SQL. No markdown fences. Start with a comment explaining the approach.

Also generate a Next.js API route (app/api/${spec.routeName}/route.ts) for any server-side operations.
Separate the SQL and the API route with a line: --- API ROUTE ---` }],
      }),
    });
    const migData = await migRes.json();
    const migText = (migData.content?.[0]?.text || '').replace(/^```\w*\n?/gm, '').replace(/\n?```$/gm, '').trim();

    if (migText.includes('--- API ROUTE ---')) {
      const [sql, api] = migText.split('--- API ROUTE ---');
      migration = sql.trim();
      apiRoutes = api.trim();
    } else {
      migration = migText;
    }
  }

  // Generate dock entry
  const icon = guessIcon(spec.appName, spec.description);
  const dockEntry = `  { key: '/${spec.routeName}', name: '${spec.appName.replace('BOSS ', '')}', icon: '${icon}' },`;

  // Generate homepage entry
  const homepageEntry = `  { href: '/${spec.routeName}', name: '${spec.appName}', desc: '${spec.description.slice(0, 80)}', icon: '${icon}', color: 'bg-[#5DCAA5]/10' },`;

  // Build files list
  const files: { path: string; code: string; type: string }[] = [];
  const mainPath = compSpec.generates[0]?.pathTemplate.replace('{slug}', spec.routeName) || `app/(tools)/${spec.routeName}/page.tsx`;
  files.push({ path: mainPath, code: pageCode, type: 'main' });
  if (migration) files.push({ path: `supabase/migrations/${spec.routeName}.sql`, code: migration, type: 'migration' });
  if (apiRoutes) files.push({ path: `app/api/${spec.routeName}/route.ts`, code: apiRoutes, type: 'api' });

  // Generate documentation
  const documentation = `# ${spec.appName}

## Overview
${spec.description}

## Component Type
**${compSpec.label}** — ${compSpec.description}

## Source
- Repository: [${spec.repoName}](${spec.repoUrl})
- Tech Stack: ${spec.techStack}
- Target Studio: ${spec.targetStudio}

## Features
${spec.features.map(f => `- ${f}`).join('\n')}

## Generated Files
${files.map(f => `- \`${f.path}\` — ${f.type}`).join('\n')}

## Installation
${compSpec.addsToDock ? '1. Add to dock in `app/(tools)/layout.tsx`' : ''}
${compSpec.addsToHomepage ? '2. Add to homepage in `app/page.tsx`' : ''}
${needsDB ? '3. Run database migration in Supabase SQL Editor' : ''}
${compSpec.needsApiRoute ? '4. Create API route' : ''}
5. Build: \`npx next build\`
6. Deploy: \`npx vercel --prod --yes\`

## Removal
To uninstall this component:
${files.map(f => `- Delete \`${f.path}\``).join('\n')}
${compSpec.addsToDock ? '- Remove dock entry from `app/(tools)/layout.tsx`' : ''}
${compSpec.addsToHomepage ? '- Remove homepage entry from `app/page.tsx`' : ''}
${needsDB ? '- Drop tables (see migration for table names)' : ''}

---
*Auto-generated by BOSS Repos Builder*
`;

  // Register as installed component
  const componentFiles: ComponentFile[] = files.map(f => ({ path: f.path, type: f.type as ComponentFile['type'], content: f.code }));
  installComponent({
    id: 'comp-' + Date.now(),
    type: spec.componentType,
    name: spec.appName,
    slug: spec.routeName,
    repoName: spec.repoName,
    version: '1.0.0',
    installedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    status: 'active',
    files: componentFiles,
    config: { targetStudio: spec.targetStudio, needsDB },
  });

  return { pageCode, dockEntry, homepageEntry, routeName: spec.routeName, appName: spec.appName, componentType: spec.componentType, migration, apiRoutes, needsDB, files, documentation };
}

function guessIcon(name: string, desc: string): string {
  const text = (name + ' ' + desc).toLowerCase();
  if (text.includes('video') || text.includes('record') || text.includes('capture')) return '📹';
  if (text.includes('audio') || text.includes('music') || text.includes('podcast')) return '🎵';
  if (text.includes('chat') || text.includes('message')) return '💬';
  if (text.includes('code') || text.includes('dev') || text.includes('terminal')) return '⚡';
  if (text.includes('design') || text.includes('ui') || text.includes('draw')) return '🎨';
  if (text.includes('data') || text.includes('analytic') || text.includes('chart')) return '📊';
  if (text.includes('doc') || text.includes('note') || text.includes('write')) return '📝';
  if (text.includes('search') || text.includes('find')) return '🔍';
  if (text.includes('mail') || text.includes('email')) return '📧';
  if (text.includes('calendar') || text.includes('schedule')) return '📅';
  if (text.includes('photo') || text.includes('image')) return '🖼️';
  if (text.includes('ai') || text.includes('agent') || text.includes('bot')) return '🤖';
  if (text.includes('graph') || text.includes('knowledge')) return '🕸️';
  if (text.includes('career') || text.includes('hr') || text.includes('recruit')) return '👥';
  if (text.includes('money') || text.includes('finance') || text.includes('invoice')) return '💰';
  return '🔧';
}

/**
 * Write the generated page to the filesystem
 * NOTE: This only works server-side / in development
 * In production, the code would be committed to git + redeployed
 */
export function generateDeployInstructions(result: BuildResult): string {
  let instructions = `# Auto-Build: ${result.appName}

## 1. Create the page file:
\`\`\`bash
mkdir -p app/(tools)/${result.routeName}
\`\`\`

Write this to \`app/(tools)/${result.routeName}/page.tsx\`:
\`\`\`tsx
${result.pageCode}
\`\`\`

## 2. Add to dock (app/(tools)/layout.tsx):
\`\`\`
${result.dockEntry}
\`\`\`

## 3. Add to homepage (app/page.tsx tools array):
\`\`\`
${result.homepageEntry}
\`\`\``;

  if (result.needsDB && result.migration) {
    instructions += `

## 4. Run database migration (Supabase SQL Editor):
\`\`\`sql
${result.migration}
\`\`\``;
  }

  if (result.apiRoutes) {
    instructions += `

## ${result.needsDB ? '5' : '4'}. Create API route:
Write this to \`app/api/${result.routeName}/route.ts\`:
\`\`\`typescript
${result.apiRoutes}
\`\`\``;
  }

  instructions += `

## ${result.needsDB ? '6' : result.apiRoutes ? '5' : '4'}. Build & Deploy:
\`\`\`bash
npx next build && npx vercel --prod --yes
\`\`\`
`;

  return instructions.trim();
}
