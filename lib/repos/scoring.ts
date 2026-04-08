/**
 * BOSS Repos — Repository quality scoring and health metrics
 */

export interface RepoScore {
  overall: number; // 0-100
  popularity: number;
  maintenance: number;
  documentation: number;
  community: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  flags: string[];
}

export function scoreRepo(repo: {
  stars: number;
  language: string | null;
  license: string | null;
  description: string;
  topics: string[];
  updatedAt: string;
}): RepoScore {
  const flags: string[] = [];
  let popularity = 0;
  let maintenance = 0;
  let documentation = 0;
  let community = 0;

  // Popularity (0-25)
  if (repo.stars >= 10000) popularity = 25;
  else if (repo.stars >= 5000) popularity = 22;
  else if (repo.stars >= 1000) popularity = 18;
  else if (repo.stars >= 500) popularity = 14;
  else if (repo.stars >= 100) popularity = 10;
  else if (repo.stars >= 50) popularity = 7;
  else if (repo.stars >= 10) popularity = 4;
  else popularity = 2;

  // Maintenance (0-25)
  const daysSinceUpdate = Math.floor((Date.now() - new Date(repo.updatedAt).getTime()) / 86400000);
  if (daysSinceUpdate <= 7) { maintenance = 25; }
  else if (daysSinceUpdate <= 30) { maintenance = 22; }
  else if (daysSinceUpdate <= 90) { maintenance = 18; }
  else if (daysSinceUpdate <= 180) { maintenance = 12; }
  else if (daysSinceUpdate <= 365) { maintenance = 6; flags.push('Stale (6+ months)'); }
  else { maintenance = 2; flags.push('Inactive (1+ year)'); }

  // Documentation (0-25)
  if (repo.description && repo.description.length > 50) documentation += 8;
  else if (repo.description) documentation += 4;
  else flags.push('No description');

  if (repo.topics.length >= 5) documentation += 8;
  else if (repo.topics.length >= 2) documentation += 5;
  else if (repo.topics.length >= 1) documentation += 2;
  else flags.push('No topics');

  if (repo.license) documentation += 9;
  else { documentation += 0; flags.push('No license'); }

  // Community (0-25)
  if (repo.stars >= 100 && repo.topics.length >= 3) community = 20;
  else if (repo.stars >= 50 && repo.topics.length >= 2) community = 15;
  else if (repo.stars >= 10) community = 10;
  else community = 5;

  if (repo.language) community += 5;
  else flags.push('No language detected');

  const overall = Math.min(100, popularity + maintenance + documentation + community);
  const grade = overall >= 80 ? 'A' : overall >= 65 ? 'B' : overall >= 50 ? 'C' : overall >= 35 ? 'D' : 'F';

  return { overall, popularity, maintenance, documentation, community, grade, flags };
}

export const GRADE_COLORS: Record<string, string> = {
  A: '#059669', B: '#5DCAA5', C: '#E8C86A', D: '#D85A30', F: '#EF4444',
};
