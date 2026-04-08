/**
 * BOSS Component Registry
 * Manages installed components across all types: apps, skills, agents, engines, etc.
 * Handles build, install, update, and removal.
 */

export type ComponentType = 'app' | 'skill' | 'agent' | 'engine' | 'workflow' | 'integration' | 'template' | 'tool' | 'lib';

export interface InstalledComponent {
  id: string;
  type: ComponentType;
  name: string;             // "BOSS Capture"
  slug: string;             // "capture"
  repoId?: number;          // linked repo from catalog
  repoName?: string;        // "CapSoftware/Cap"
  version: string;          // "1.0.0"
  installedAt: string;
  updatedAt: string;
  status: 'active' | 'disabled' | 'error';
  files: ComponentFile[];   // what files were created
  config: Record<string, unknown>;
}

export interface ComponentFile {
  path: string;             // "app/(tools)/capture/page.tsx"
  type: 'page' | 'lib' | 'api' | 'migration' | 'config' | 'test';
  content?: string;         // the generated code (stored for removal/rollback)
}

// What each component type generates
export const COMPONENT_SPECS: Record<ComponentType, {
  label: string;
  icon: string;
  description: string;
  generates: { type: ComponentFile['type']; pathTemplate: string; description: string }[];
  installsTo: string;       // where it lives in the project
  addsToDock: boolean;
  addsToHomepage: boolean;
  needsApiRoute: boolean;
  prompt: string;           // AI prompt prefix for generation
}> = {
  app: {
    label: 'App',
    icon: '📱',
    description: 'Full UI tool with its own page, accessible from dock and homepage',
    generates: [
      { type: 'page', pathTemplate: 'app/(tools)/{slug}/page.tsx', description: 'React page component' },
      { type: 'api', pathTemplate: 'app/api/{slug}/route.ts', description: 'API route (if needed)' },
      { type: 'migration', pathTemplate: 'supabase/migrations/{slug}.sql', description: 'Database migration (if needed)' },
    ],
    installsTo: 'app/(tools)/',
    addsToDock: true,
    addsToHomepage: true,
    needsApiRoute: true,
    prompt: 'Generate a complete Next.js page component for a BOSS.CEO tool app.',
  },
  skill: {
    label: 'Skill',
    icon: '🧩',
    description: 'Reusable AI capability that agents and apps can import and use',
    generates: [
      { type: 'lib', pathTemplate: 'lib/skills/{slug}.ts', description: 'Skill module with typed interface' },
      { type: 'test', pathTemplate: 'lib/skills/{slug}.test.ts', description: 'Unit tests' },
    ],
    installsTo: 'lib/skills/',
    addsToDock: false,
    addsToHomepage: false,
    needsApiRoute: false,
    prompt: `Generate a TypeScript skill module for BOSS.

The skill must export:
- A typed interface for input/output
- A main function that performs the skill
- Error handling with typed errors
- Example usage in JSDoc comments

Pattern:
export interface {Name}Input { ... }
export interface {Name}Output { ... }
export async function {name}(input: {Name}Input): Promise<{Name}Output> { ... }`,
  },
  agent: {
    label: 'Agent',
    icon: '🤖',
    description: 'AI agent definition with persona, tools, and system prompt',
    generates: [
      { type: 'lib', pathTemplate: 'lib/agents/{slug}.ts', description: 'Agent definition + system prompt' },
      { type: 'config', pathTemplate: 'lib/agents/{slug}.config.json', description: 'Agent config (tools, memory, governance)' },
    ],
    installsTo: 'lib/agents/',
    addsToDock: false,
    addsToHomepage: false,
    needsApiRoute: false,
    prompt: `Generate a BOSS AI agent definition.

The agent must export:
- SYSTEM_PROMPT: the agent's system prompt
- AGENT_CONFIG: { name, role, tools[], personality, memoryType, governanceLevel }
- A typed interface for the agent's capabilities
- Tool definitions the agent can use

Pattern:
export const SYSTEM_PROMPT = "You are {Name}..."
export const AGENT_CONFIG = { name: '...', role: '...', tools: [...] }
export interface {Name}Agent { ... }`,
  },
  engine: {
    label: 'Engine',
    icon: '⚙️',
    description: 'Intelligence engine providing data or computation services',
    generates: [
      { type: 'lib', pathTemplate: 'lib/engines/{slug}/index.ts', description: 'Engine module' },
      { type: 'api', pathTemplate: 'app/api/engines/{slug}/route.ts', description: 'Engine API endpoint' },
      { type: 'test', pathTemplate: 'lib/engines/{slug}/{slug}.test.ts', description: 'Tests' },
    ],
    installsTo: 'lib/engines/',
    addsToDock: false,
    addsToHomepage: false,
    needsApiRoute: true,
    prompt: `Generate a BOSS intelligence engine module.

Engines provide data services. They must export:
- Typed interfaces for all inputs/outputs
- Async functions for each capability
- Error handling with retries
- Cache-friendly design (pure functions where possible)
- An API route handler for HTTP access`,
  },
  workflow: {
    label: 'Workflow',
    icon: '🔄',
    description: 'Automation workflow with triggers, steps, and outputs',
    generates: [
      { type: 'lib', pathTemplate: 'lib/workflows/{slug}.ts', description: 'Workflow definition' },
      { type: 'config', pathTemplate: 'lib/workflows/{slug}.config.json', description: 'Workflow config (triggers, steps)' },
    ],
    installsTo: 'lib/workflows/',
    addsToDock: false,
    addsToHomepage: false,
    needsApiRoute: false,
    prompt: `Generate a BOSS workflow automation definition.

The workflow must export:
- WORKFLOW_CONFIG: { trigger, steps[], outputs[] }
- Step handler functions
- Error handling and retry logic
- Typed input/output interfaces`,
  },
  integration: {
    label: 'Integration',
    icon: '🔌',
    description: 'Connector between BOSS and an external service',
    generates: [
      { type: 'lib', pathTemplate: 'lib/integrations/{slug}.ts', description: 'Integration connector' },
      { type: 'api', pathTemplate: 'app/api/integrations/{slug}/route.ts', description: 'Webhook endpoint' },
    ],
    installsTo: 'lib/integrations/',
    addsToDock: false,
    addsToHomepage: false,
    needsApiRoute: true,
    prompt: `Generate a BOSS integration connector.

Must export:
- connect(): establish connection
- sync(): synchronize data
- webhook handler for incoming events
- Typed data mapping interfaces
- Auth handling (API key, OAuth)`,
  },
  template: {
    label: 'Template',
    icon: '📋',
    description: 'Starter template or scaffold for new projects',
    generates: [
      { type: 'config', pathTemplate: 'templates/{slug}/template.json', description: 'Template config' },
      { type: 'lib', pathTemplate: 'templates/{slug}/scaffold.ts', description: 'Scaffold generator' },
    ],
    installsTo: 'templates/',
    addsToDock: false,
    addsToHomepage: false,
    needsApiRoute: false,
    prompt: 'Generate a BOSS project template scaffold with config and file generators.',
  },
  tool: {
    label: 'Tool',
    icon: '🔧',
    description: 'Internal developer tool or utility',
    generates: [
      { type: 'lib', pathTemplate: 'lib/tools/{slug}.ts', description: 'Tool module' },
    ],
    installsTo: 'lib/tools/',
    addsToDock: false,
    addsToHomepage: false,
    needsApiRoute: false,
    prompt: 'Generate a BOSS internal developer tool module with typed interfaces and exports.',
  },
  lib: {
    label: 'Library',
    icon: '📚',
    description: 'Shared library or package used by multiple components',
    generates: [
      { type: 'lib', pathTemplate: 'lib/{slug}/index.ts', description: 'Library entry point' },
      { type: 'test', pathTemplate: 'lib/{slug}/{slug}.test.ts', description: 'Tests' },
    ],
    installsTo: 'lib/',
    addsToDock: false,
    addsToHomepage: false,
    needsApiRoute: false,
    prompt: 'Generate a BOSS shared library module with typed exports, error handling, and JSDoc documentation.',
  },
};

/**
 * Load installed components from localStorage
 */
export function getInstalledComponents(): InstalledComponent[] {
  if (typeof window === 'undefined') return [];
  const saved = localStorage.getItem('boss_installed_components');
  return saved ? JSON.parse(saved) : [];
}

export function saveInstalledComponents(components: InstalledComponent[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('boss_installed_components', JSON.stringify(components));
}

export function installComponent(component: InstalledComponent) {
  const existing = getInstalledComponents();
  saveInstalledComponents([...existing.filter(c => c.id !== component.id), component]);
}

export function uninstallComponent(id: string) {
  const existing = getInstalledComponents();
  saveInstalledComponents(existing.filter(c => c.id !== id));
}

export function getComponentBySlug(slug: string): InstalledComponent | null {
  return getInstalledComponents().find(c => c.slug === slug) || null;
}
