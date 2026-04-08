/**
 * BOSS Repos — Fork naming convention and execution
 *
 * Cintrico GitHub naming convention:
 *   boss-apps-{name}        — Marketplace apps (Capture, Scribe, etc.)
 *   boss-skills-{name}      — Reusable skills/capabilities
 *   boss-agents-{name}      — AI agent definitions
 *   boss-engines-{name}     — Intelligence engines
 *   boss-workflows-{name}   — Automation workflows
 *   boss-integrations-{name} — Connectors and bridges
 *   boss-templates-{name}   — Starter templates
 *   boss-tools-{name}       — Internal developer tools
 *   boss-libs-{name}        — Shared libraries
 */

export type ForkPrefix =
  | 'boss-apps'
  | 'boss-skills'
  | 'boss-agents'
  | 'boss-engines'
  | 'boss-workflows'
  | 'boss-integrations'
  | 'boss-templates'
  | 'boss-tools'
  | 'boss-libs';

export const FORK_PREFIXES: { value: ForkPrefix; label: string; description: string; icon: string }[] = [
  { value: 'boss-apps', label: 'App', description: 'Marketplace app (Capture, Scribe, Draw)', icon: '📱' },
  { value: 'boss-skills', label: 'Skill', description: 'Reusable AI capability', icon: '🧩' },
  { value: 'boss-agents', label: 'Agent', description: 'AI agent definition', icon: '🤖' },
  { value: 'boss-engines', label: 'Engine', description: 'Intelligence engine (FAA, Geo, etc.)', icon: '⚙️' },
  { value: 'boss-workflows', label: 'Workflow', description: 'Automation workflow', icon: '🔄' },
  { value: 'boss-integrations', label: 'Integration', description: 'Connector/bridge to external service', icon: '🔌' },
  { value: 'boss-templates', label: 'Template', description: 'Starter template or scaffold', icon: '📋' },
  { value: 'boss-tools', label: 'Tool', description: 'Internal developer tool', icon: '🔧' },
  { value: 'boss-libs', label: 'Library', description: 'Shared library/package', icon: '📚' },
];

export function generateForkName(prefix: ForkPrefix, repoName: string): string {
  // Extract just the repo name (not owner)
  const name = repoName.includes('/') ? repoName.split('/')[1] : repoName;
  // Clean: lowercase, replace spaces/special chars with hyphens
  const clean = name.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return `${prefix}-${clean}`;
}

/**
 * Fork a repo via GitHub API
 */
export async function forkRepo(
  sourceRepo: string,     // "owner/repo"
  targetOrg: string,      // "cintrico" or "" for personal
  newName: string,         // "boss-apps-capture"
  githubToken: string,
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    const body: any = {};
    if (targetOrg) body.organization = targetOrg;
    if (newName) body.name = newName;

    const res = await fetch(`https://api.github.com/repos/${sourceRepo}/forks`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${githubToken}`,
        Accept: 'application/vnd.github.v3+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const err = await res.json();
      return { success: false, error: err.message || `GitHub API ${res.status}` };
    }

    const data = await res.json();
    return { success: true, url: data.html_url };
  } catch (err: any) {
    return { success: false, error: err.message };
  }
}

/**
 * Check if GitHub token is valid
 */
export async function validateGitHubToken(token: string): Promise<{ valid: boolean; user?: string; orgs?: string[] }> {
  try {
    const res = await fetch('https://api.github.com/user', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.v3+json' },
    });
    if (!res.ok) return { valid: false };
    const user = await res.json();

    // Get orgs
    const orgsRes = await fetch('https://api.github.com/user/orgs', {
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github.v3+json' },
    });
    const orgs = orgsRes.ok ? (await orgsRes.json()).map((o: any) => o.login) : [];

    return { valid: true, user: user.login, orgs };
  } catch {
    return { valid: false };
  }
}
