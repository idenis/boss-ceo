/**
 * BOSS Repos — Curated collections and custom lists
 */

export interface RepoCollection {
  id: string;
  name: string;
  description: string;
  icon: string;
  repoIds: number[];
  createdAt: string;
}

export const DEFAULT_COLLECTIONS: Omit<RepoCollection, 'repoIds' | 'createdAt' | 'id'>[] = [
  { name: 'BOSS App Candidates', description: 'Repos being evaluated for BOSS marketplace apps', icon: '⭐' },
  { name: 'Fork Queue', description: 'Approved repos ready to fork to Cintrico', icon: '🔀' },
  { name: 'UI Inspiration', description: 'Beautiful UI libraries and component systems', icon: '🎨' },
  { name: 'AI/Agent Tools', description: 'AI frameworks, agent libraries, and LLM tools', icon: '🤖' },
  { name: 'Infrastructure', description: 'DevOps, deployment, and infrastructure tools', icon: '🏗' },
  { name: 'Watch Later', description: 'Interesting repos to evaluate later', icon: '👀' },
];
