'use client';

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { useAnthropicKey } from '@/lib/use-anthropic-key';
import { useGitHubToken } from '@/lib/github-token';
import { AnthropicBanner } from '@/lib/anthropic-banner';
import { scoreRepo, GRADE_COLORS } from '@/lib/repos/scoring';
import { FORK_PREFIXES, generateForkName, forkRepo, validateGitHubToken, type ForkPrefix } from '@/lib/repos/fork';
import { PIPELINE_STAGES, PIPELINE_CHECKLISTS, getChecklist, getNextStage, type PipelineStage } from '@/lib/repos/pipeline';
import { generateToolPage, generateDeployInstructions, type BuildResult } from '@/lib/repos/builder';
import { Button } from '@/components/ui';
import { BadgeWithDot, Badge } from '@/components/ui';
import { Input, Select, Textarea } from '@/components/ui';
import { SearchSm, RefreshCw01, Star01, GitBranch01, Cloud01, Zap } from '@untitledui/icons';
// Zap01 doesn't exist — alias Zap as Zap01 for backwards compat
const Zap01 = Zap;

type RepoStatus = 'discovered' | 'evaluating' | 'approved' | 'integrated' | 'rejected' | 'forked';
type ForkTarget = 'personal' | 'cintrico' | 'none';

interface SavedRepo {
  id: number;
  name: string;
  description: string;
  stars: number;
  language: string | null;
  license: string | null;
  url: string;
  topics: string[];
  updatedAt: string;
  // Catalog fields
  status: RepoStatus;
  forkTarget: ForkTarget;
  category: string;
  notes: string;
  bossApp: boolean; // Considered for BOSS app
  addedAt: string;
  evaluatedAt?: string;
  // Pipeline fields
  pipelineStage?: PipelineStage;
  checklist?: Record<string, boolean>;
  bossAppName?: string;
  targetStudio?: string;
  // Fork fields (restored)
  forkedAs?: string; // e.g. "cintrico/boss-apps-capture"
  forkedAt?: string;
  // Favorites — track repos to monitor before deciding to add to BOSS
  favorite?: boolean;
  favoritedAt?: string;
  // Organizational grouping
  group?: string; // user-defined group for organizational view
}

const STATUS_META: Record<RepoStatus, { label: string; color: string; icon: string; badgeColor: 'gray' | 'warning' | 'success' | 'teal' | 'error' }> = {
  discovered: { label: 'Discovered', color: '#9ca3af', icon: '🔍', badgeColor: 'gray' },
  evaluating: { label: 'Evaluating', color: '#E8C86A', icon: '🔬', badgeColor: 'warning' },
  approved: { label: 'Approved', color: '#5DCAA5', icon: '✅', badgeColor: 'success' },
  integrated: { label: 'Integrated', color: '#0F8A8A', icon: '🚀', badgeColor: 'teal' },
  rejected: { label: 'Rejected', color: '#EF4444', icon: '❌', badgeColor: 'error' },
  forked: { label: 'Forked', color: '#6B5CE7', icon: '🍴', badgeColor: 'gray' },
};

const CATEGORIES = [
  'UI Component', 'AI/ML Tool', 'Developer Tool', 'SaaS Template', 'Animation',
  'Auth/Security', 'Database', 'API/Backend', 'CLI Tool', 'Mobile',
  'Media/Video', 'Productivity', 'Analytics', 'E-commerce', 'Communication',
  'Documentation', 'Testing', 'DevOps', 'Blockchain', 'Other',
];

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

export default function ReposPage() {
  const { user, hasKey, loading: authLoading } = useAnthropicKey();
  const [repos, setRepos] = useState<SavedRepo[]>([]);
  const [view, setView] = useState<'catalog' | 'organize' | 'pipeline' | 'myrepos' | 'search' | 'suggest' | 'trending' | 'compare' | 'stats'>('catalog');
  const [myRepoFilter, setMyRepoFilter] = useState('');
  const [pipelineExpanded, setPipelineExpanded] = useState<number | null>(null);
  const [analyzingPipeline, setAnalyzingPipeline] = useState<number | null>(null);
  const [building, setBuilding] = useState<number | null>(null);
  const [buildResult, setBuildResult] = useState<BuildResult | null>(null);
  const [showBuildResult, setShowBuildResult] = useState<number | null>(null);

  const buildApp = async (repo: SavedRepo) => {
    if (!hasKey) { alert('Add Anthropic API key in Settings'); return; }
    setBuilding(repo.id);
    setBuildResult(null);
    try {
      let ai: any = null;
      try { if (repo.notes?.startsWith('{')) ai = JSON.parse(repo.notes); } catch {}

      // Determine component type from repo category
      const typeMap: Record<string, string> = { 'UI Component': 'app', 'AI/ML Tool': 'agent', 'Developer Tool': 'tool', 'Animation': 'lib', 'Auth/Security': 'lib', 'Database': 'engine', 'API/Backend': 'engine', 'CLI Tool': 'tool', 'Productivity': 'app', 'Media/Video': 'app', 'Analytics': 'app', 'Communication': 'integration' };
      const componentType = (typeMap[repo.category] || 'app') as any;

      const result = await generateToolPage({
        appName: repo.bossAppName || 'BOSS ' + repo.name.split('/')[1],
        routeName: (repo.bossAppName || repo.name.split('/')[1] || 'app').replace(/^BOSS\s*/i, '').toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, ''),
        componentType,
        repoName: repo.name,
        repoUrl: repo.url,
        description: repo.description,
        targetStudio: repo.targetStudio || 'Build',
        features: ai?.strengths || [repo.description],
        techStack: repo.language || 'TypeScript',
        isIframe: false,
      });

      setBuildResult(result);
      setShowBuildResult(repo.id);
    } catch (err: any) {
      alert('Build failed: ' + err.message);
    }
    setBuilding(null);
  };

  // AI-powered pipeline analysis
  const analyzePipelineRepo = async (repo: SavedRepo) => {
    if (!hasKey) { alert('Add your Anthropic API key in Settings to use AI analysis'); return; }
    setAnalyzingPipeline(repo.id);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({
          provider: 'anthropic', app: 'repos',
          model: 'claude-sonnet-4-20250514', max_tokens: 2000,
          messages: [{ role: 'user', content: `Analyze this GitHub repo for integration into the BOSS platform as a marketplace app.

Repo: ${repo.name}
Description: ${repo.description}
Language: ${repo.language}
License: ${repo.license}
Stars: ${repo.stars}
Topics: ${repo.topics.join(', ')}
Last updated: ${repo.updatedAt}

Return ONLY a JSON object:
{
  "bossAppName": "Suggested BOSS app name (e.g., BOSS Capture, BOSS Scribe)",
  "targetStudio": "Which BOSS studio this fits (e.g., Motion, Build, Create, Generate)",
  "forkName": "Suggested fork name following boss-apps-{name} convention",
  "summary": "One sentence on what this app does in BOSS context",
  "strengths": ["3 strengths for BOSS integration"],
  "risks": ["2-3 potential risks or concerns"],
  "effort": "low|medium|high — integration effort estimate",
  "priority": "high|medium|low — how valuable for BOSS users",
  "checklist": {
    "license_check": true/false based on license compatibility,
    "active_maintained": true/false based on last update date,
    "stars_minimum": true/false if 50+ stars,
    "no_vendor_lock": true/false estimate based on dependencies,
    "tech_stack_fit": true/false based on language/framework compatibility with Next.js/React/TypeScript,
    "code_quality": true/false estimate based on stars, maintenance, and language,
    "security_review": true/false estimate based on known patterns,
    "boss_value": true/false — would BOSS users benefit from this?,
    "effort_estimate": true (always true, you're estimating it),
    "no_overlap": true/false — does it overlap with existing BOSS tools (Draw, Research, Domains, Capture, Scribe, Calc, Code, Leads, Notes, QR, Timer, Diff, Image, CSV, PDF, Repos, Prompts)?
  },
  "recommendation": "YES_BOSS_APP" or "MAYBE_WITH_CHANGES" or "NOT_RECOMMENDED",
  "recommendationReason": "One sentence explaining the recommendation",
  "recommendations": ["3-4 specific next steps for this repo"]
}` }],
        }),
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || '';
      const match = text.match(/\{[\s\S]*\}/);
      if (match) {
        const analysis = JSON.parse(match[0]);
        // Auto-fill from AI analysis
        const autoChecklist: Record<string, boolean> = {};
        if (analysis.checklist) {
          Object.entries(analysis.checklist).forEach(([k, v]) => {
            if (v === true || v === false) autoChecklist[k] = v as boolean;
          });
        }
        // Auto-advance stage based on recommendation
        const autoStage = analysis.recommendation === 'YES_BOSS_APP' ? 'approved' as PipelineStage
          : analysis.recommendation === 'MAYBE_WITH_CHANGES' ? 'evaluated' as PipelineStage
          : repo.pipelineStage || 'discovered' as PipelineStage;

        updateRepo(repo.id, {
          bossAppName: analysis.bossAppName || repo.bossAppName,
          targetStudio: analysis.targetStudio,
          pipelineStage: autoStage,
          checklist: { ...repo.checklist, ...autoChecklist },
          notes: JSON.stringify({
            summary: analysis.summary,
            effort: analysis.effort,
            priority: analysis.priority,
            strengths: analysis.strengths,
            risks: analysis.risks,
            recommendations: analysis.recommendations,
            forkName: analysis.forkName,
            recommendation: analysis.recommendation,
            recommendationReason: analysis.recommendationReason,
            analyzedAt: new Date().toISOString(),
          }),
        });
      }
    } catch (err: any) {
      alert('Analysis failed: ' + err.message);
    }
    setAnalyzingPipeline(null);
  };
  const [trendingRepos, setTrendingRepos] = useState<any[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const [trendingPeriod, setTrendingPeriod] = useState('weekly');
  const [trendingLang, setTrendingLang] = useState('');
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [collections, setCollections] = useState<{ id: string; name: string; icon: string; repoIds: number[] }[]>([]);
  const [savingToSupabase, setSavingToSupabase] = useState(false);

  // My GitHub repos
  const [myRepos, setMyRepos] = useState<any[]>([]);
  const [loadingMyRepos, setLoadingMyRepos] = useState(false);

  const fetchMyRepos = async () => {
    if (!ghToken) return;
    setLoadingMyRepos(true);
    try {
      // Fetch personal repos
      const personalRes = await fetch('https://api.github.com/user/repos?per_page=100&sort=updated&affiliation=owner', {
        headers: { Authorization: `Bearer ${ghToken}`, Accept: 'application/vnd.github.v3+json' },
      });
      const personal = personalRes.ok ? await personalRes.json() : [];

      // Fetch org repos for each org
      let orgRepos: any[] = [];
      for (const org of ghOrgs) {
        const orgRes = await fetch(`https://api.github.com/orgs/${org}/repos?per_page=100&sort=updated`, {
          headers: { Authorization: `Bearer ${ghToken}`, Accept: 'application/vnd.github.v3+json' },
        });
        if (orgRes.ok) {
          const repos = await orgRes.json();
          orgRepos = [...orgRepos, ...repos];
        }
      }

      const all = [...personal, ...orgRepos].map((r: any) => ({
        id: r.id,
        name: r.full_name,
        description: r.description?.slice(0, 150) || '',
        stars: r.stargazers_count,
        language: r.language,
        license: r.license?.spdx_id || null,
        url: r.html_url,
        topics: r.topics?.slice(0, 5) || [],
        updatedAt: r.updated_at,
        fork: r.fork,
        owner: r.owner?.login,
        private: r.private,
      }));

      setMyRepos(all);
    } catch { setMyRepos([]); }
    setLoadingMyRepos(false);
  };

  // Note: auto-load triggered below after ghToken is declared

  // GitHub token — stored in encrypted vault via boss-proxy
  const { token: vaultGhToken, loading: ghTokenLoading, saveToken: vaultSaveToken, removeToken: vaultRemoveToken } = useGitHubToken();
  const [ghToken, setGhToken] = useState('');
  const [ghUser, setGhUser] = useState('');
  const [ghOrgs, setGhOrgs] = useState<string[]>([]);

  // Sync vault token into local state + validate with GitHub API
  useEffect(() => {
    if (ghTokenLoading) return;
    if (vaultGhToken) {
      setGhToken(vaultGhToken);
      validateGitHubToken(vaultGhToken).then(r => {
        if (r.valid) { setGhUser(r.user || ''); setGhOrgs(r.orgs || []); }
      });
    }
  }, [vaultGhToken, ghTokenLoading]);

  const saveGhToken = async (token: string) => {
    const result = await validateGitHubToken(token);
    if (result.valid) {
      const saved = await vaultSaveToken(token);
      if (saved) {
        setGhToken(token);
        setGhUser(result.user || '');
        setGhOrgs(result.orgs || []);
        alert('GitHub token encrypted & saved! User: ' + result.user + ', Orgs: ' + (result.orgs?.join(', ') || 'none'));
      } else {
        alert('Failed to save token to vault. Are you signed in?');
      }
    } else {
      alert('Invalid token');
    }
  };

  // Favorites / pinned repos (track before deciding to add to BOSS)
  const toggleFavorite = (id: number) => {
    setRepos(prev => prev.map(r => r.id === id ? { ...r, favorite: !r.favorite, favoritedAt: !r.favorite ? new Date().toISOString() : undefined } : r));
  };

  // ─── Fork state ─────────────────────────────────────────
  const [forkingRepo, setForkingRepo] = useState<SavedRepo | null>(null);
  const [forkPrefix, setForkPrefix] = useState<ForkPrefix>('boss-apps');
  const [customForkPrefix, setCustomForkPrefix] = useState('');
  const [forkName, setForkName] = useState('');
  const [forkOrg, setForkOrg] = useState(''); // '' = personal, or org name
  const [forking, setForking] = useState(false);

  const openForkDialog = (repo: SavedRepo) => {
    if (!ghToken) {
      alert('Add your GitHub token first (bottom of page) to enable forking');
      return;
    }
    setForkingRepo(repo);
    setForkPrefix('boss-apps');
    setCustomForkPrefix('');
    const baseName = repo.name.split('/')[1] || 'repo';
    setForkName(generateForkName('boss-apps', baseName));
    setForkOrg(ghOrgs.includes('cintrico') ? 'cintrico' : (ghOrgs[0] || ''));
  };

  const executeFork = async () => {
    if (!forkingRepo || !ghToken) return;
    setForking(true);
    try {
      const finalName = forkName || generateForkName(forkPrefix, forkingRepo.name.split('/')[1]);
      const result = await forkRepo(forkingRepo.name, forkOrg, finalName, ghToken);
      if (result.success) {
        const forkedAs = `${forkOrg || ghUser}/${finalName}`;
        updateRepo(forkingRepo.id, {
          status: 'forked',
          forkTarget: forkOrg === 'cintrico' ? 'cintrico' : forkOrg ? 'none' : 'personal',
          forkedAs,
          forkedAt: new Date().toISOString(),
        });
        alert(`✅ Forked to ${forkedAs}\n\n${result.url || ''}`);
        setForkingRepo(null);
        // Refresh my repos so the new fork shows up
        if (view === 'myrepos') fetchMyRepos();
      } else {
        alert('Fork failed: ' + (result.error || 'unknown error'));
      }
    } catch (err: any) {
      alert('Fork failed: ' + err.message);
    }
    setForking(false);
  };

  const [customCategories, setCustomCategories] = useState<string[]>([]);
  const [newCategory, setNewCategory] = useState('');
  const [showCatManager, setShowCatManager] = useState(false);

  // Suggestions
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [suggesting, setSuggesting] = useState(false);

  // Update checking
  const [updates, setUpdates] = useState<{ repo: SavedRepo; newStars: number; changed: boolean }[]>([]);
  const [checking, setChecking] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [filter, setFilter] = useState<RepoStatus | 'all' | 'boss'>('all');
  const [catFilter, setCatFilter] = useState('');
  const [addingUrl, setAddingUrl] = useState('');
  const [addingRepo, setAddingRepo] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<'addedAt' | 'stars' | 'name' | 'status'>('addedAt');

  // Load/save
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem('boss_repos_catalog');
    if (saved) setRepos(JSON.parse(saved));
    const cats = localStorage.getItem('boss_repos_categories');
    if (cats) setCustomCategories(JSON.parse(cats));
  }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('boss_repos_catalog', JSON.stringify(repos));
  }, [repos]);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('boss_repos_categories', JSON.stringify(customCategories));
  }, [customCategories]);

  const allCategories = [...CATEGORIES, ...customCategories.filter(c => !CATEGORIES.includes(c))];

  // Load collections
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const c = localStorage.getItem('boss_repos_collections');
    if (c) setCollections(JSON.parse(c));
  }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('boss_repos_collections', JSON.stringify(collections));
  }, [collections]);

  // Fetch trending repos
  const fetchTrending = async () => {
    setTrendingLoading(true);
    const since = trendingPeriod === 'daily' ? 1 : trendingPeriod === 'weekly' ? 7 : 30;
    const date = new Date(Date.now() - since * 86400000).toISOString().split('T')[0];
    const langQuery = trendingLang ? `+language:${trendingLang}` : '';
    try {
      const res = await fetch(`/api/github?q=${encodeURIComponent(`created:>${date} stars:>10${langQuery}`)}`);
      const data = await res.json();
      setTrendingRepos(data.repos || []);
    } catch { setTrendingRepos([]); }
    setTrendingLoading(false);
  };

  // Save catalog to Supabase
  const saveCatalogToCloud = async () => {
    setSavingToSupabase(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { alert('Sign in first'); setSavingToSupabase(false); return; }
      await supabase.from('boss_projects').upsert({
        user_id: session.user.id,
        app: 'repos',
        title: 'Repo Catalog',
        content: { repos, collections, customCategories, savedAt: new Date().toISOString() },
      }, { onConflict: 'user_id,app' });
      alert('Catalog saved to cloud!');
    } catch (err: any) { alert('Save failed: ' + err.message); }
    setSavingToSupabase(false);
  };

  // Load catalog from Supabase
  const loadCatalogFromCloud = async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const { data } = await supabase.from('boss_projects').select('content').eq('user_id', session.user.id).eq('app', 'repos').single();
      if (data?.content?.repos) {
        setRepos(data.content.repos);
        if (data.content.collections) setCollections(data.content.collections);
        if (data.content.customCategories) setCustomCategories(data.content.customCategories);
        alert('Catalog loaded from cloud!');
      }
    } catch { /* no cloud data */ }
  };

  // Toggle compare
  const toggleCompare = (id: number) => {
    setCompareIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : prev.length < 4 ? [...prev, id] : prev);
  };

  // Check for updates on cataloged repos
  const checkUpdates = async () => {
    setChecking(true);
    const results: typeof updates = [];
    for (const repo of repos.slice(0, 20)) { // limit to 20 to avoid rate limits
      try {
        const name = repo.name;
        const res = await fetch(`https://api.github.com/repos/${name}`, {
          headers: { Accept: 'application/vnd.github.v3+json', 'User-Agent': 'BOSS-CEO' },
        });
        if (res.ok) {
          const data = await res.json();
          const newStars = data.stargazers_count;
          const changed = newStars !== repo.stars || data.updated_at !== repo.updatedAt;
          results.push({ repo, newStars, changed });
          if (changed) {
            setRepos(prev => prev.map(r => r.id === repo.id ? { ...r, stars: newStars, updatedAt: data.updated_at, description: data.description?.slice(0, 200) || r.description } : r));
          }
        }
      } catch { /* skip */ }
      await new Promise(r => setTimeout(r, 300)); // rate limit
    }
    setUpdates(results);
    setChecking(false);
  };

  // AI suggestions based on cataloged repos
  const getSuggestions = async () => {
    if (!hasKey || repos.length === 0) return;
    setSuggesting(true);
    try {
      const repoSummary = repos.slice(0, 15).map(r => `${r.name} (${r.language}, ${r.category}, ⭐${r.stars}): ${r.description}`).join('\n');
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;
      const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session.access_token },
        body: JSON.stringify({
          provider: 'anthropic', app: 'repos',
          model: 'claude-sonnet-4-20250514', max_tokens: 2000,
          messages: [{ role: 'user', content: `Based on these GitHub repos I've cataloged, suggest 8-10 similar or complementary repos I should check out. Focus on high-quality, well-maintained open source projects.

My cataloged repos:
${repoSummary}

Return ONLY a JSON array:
[{"name":"owner/repo","reason":"Why this fits","searchQuery":"search terms to find it on GitHub"}]` }],
        }),
      });
      const data = await res.json();
      const text = data.content?.[0]?.text || '';
      const match = text.match(/\[[\s\S]*\]/);
      if (match) setSuggestions(JSON.parse(match[0]));
    } catch { /* */ }
    setSuggesting(false);
  };

  // Search GitHub
  const search = useCallback(async () => {
    if (!searchQuery.trim()) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/github?q=${encodeURIComponent(searchQuery)}`);
      const data = await res.json();
      setSearchResults(data.repos || []);
    } catch { setSearchResults([]); }
    setSearching(false);
  }, [searchQuery]);

  // Add from search result
  const addFromSearch = (repo: any) => {
    if (repos.some(r => r.id === repo.id)) return;
    setRepos(prev => [{
      ...repo,
      status: 'discovered',
      forkTarget: 'none',
      category: 'Other',
      notes: '',
      bossApp: false,
      addedAt: new Date().toISOString(),
    }, ...prev]);
  };

  // Add by URL
  const addByUrl = async () => {
    if (!addingUrl.trim()) return;
    setAddingRepo(true);
    try {
      // Parse GitHub URL: https://github.com/owner/repo
      const match = addingUrl.match(/github\.com\/([^\/]+\/[^\/\s?#]+)/);
      if (!match) { alert('Invalid GitHub URL'); setAddingRepo(false); return; }
      const fullName = match[1].replace(/\.git$/, '');

      const res = await fetch(`https://api.github.com/repos/${fullName}`, {
        headers: { Accept: 'application/vnd.github.v3+json', 'User-Agent': 'BOSS-CEO' },
      });
      if (!res.ok) { alert('Repo not found'); setAddingRepo(false); return; }
      const r = await res.json();

      if (repos.some(repo => repo.id === r.id)) { alert('Already in catalog'); setAddingRepo(false); return; }

      setRepos(prev => [{
        id: r.id,
        name: r.full_name,
        description: r.description?.slice(0, 200) || '',
        stars: r.stargazers_count,
        language: r.language,
        license: r.license?.spdx_id || null,
        url: r.html_url,
        topics: r.topics?.slice(0, 8) || [],
        updatedAt: r.updated_at,
        status: 'discovered',
        forkTarget: 'none',
        category: 'Other',
        notes: '',
        bossApp: false,
        addedAt: new Date().toISOString(),
      }, ...prev]);
      setAddingUrl('');
    } catch (err: any) { alert('Error: ' + err.message); }
    setAddingRepo(false);
  };

  // Update repo
  const updateRepo = (id: number, updates: Partial<SavedRepo>) => {
    setRepos(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
  };

  const removeRepo = (id: number) => {
    setRepos(prev => prev.filter(r => r.id !== id));
    setEditingId(null);
  };

  // Filter + sort
  const filtered = repos
    .filter(r => filter === 'all' ? true : filter === 'boss' ? r.bossApp : r.status === filter)
    .filter(r => !catFilter || r.category === catFilter)
    .sort((a, b) => {
      if (sortBy === 'stars') return b.stars - a.stars;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime();
    });

  // Stats
  const stats = {
    total: repos.length,
    discovered: repos.filter(r => r.status === 'discovered').length,
    evaluating: repos.filter(r => r.status === 'evaluating').length,
    approved: repos.filter(r => r.status === 'approved').length,
    forked: repos.filter(r => r.status === 'forked').length,
    integrated: repos.filter(r => r.status === 'integrated').length,
    bossApps: repos.filter(r => r.bossApp).length,
    languages: [...new Set(repos.map(r => r.language).filter(Boolean))],
    categories: [...new Set(repos.map(r => r.category))],
  };

  return (
    <div className="h-full flex flex-col overflow-hidden">
      <div className="flex-1 overflow-auto px-6 py-4 max-w-screen-2xl mx-auto w-full">
        <AnthropicBanner user={user} hasKey={hasKey} loading={authLoading} />

        {/* Tabs */}
        <div className="flex gap-1 mb-4 bg-gray-100 p-0.5 rounded-lg text-xs">
          {([['catalog', `📦 (${repos.length})`], ['organize', `🗂 Organize`], ['pipeline', `🚀 Pipeline (${repos.filter(r => r.bossApp).length})`], ['myrepos', `🏠 GitHub`], ['search', '🔍 Search'], ['trending', '🔥 Trending'], ['suggest', '💡 Suggest'], ['compare', `⚖ Compare`], ['stats', '📊 Stats']] as [typeof view, string][]).map(([v, label]) => (
            <button key={v} onClick={() => setView(v)}
              className={`flex-1 py-2 rounded-md font-medium transition-colors ${view === v ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500'}`}>
              {label}
            </button>
          ))}
        </div>

        {/* ═══ PIPELINE ═══ */}
        {view === 'pipeline' && (() => {
          const bossApps = repos.filter(r => r.bossApp);
          const [activeStage, setActiveStageLocal] = [
            (typeof window !== 'undefined' && localStorage.getItem('boss_pipeline_stage')) || 'discovered',
            (s: string) => { localStorage.setItem('boss_pipeline_stage', s); }
          ];
          const currentStageRepos = bossApps.filter(r => (r.pipelineStage || 'discovered') === activeStage);

          return (
            <div className="flex flex-col h-full">
              {bossApps.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <div className="text-4xl mb-3">🚀</div>
                  <div className="text-sm font-medium">No BOSS components in pipeline</div>
                  <div className="text-xs mt-1">Go to Catalog → check &quot;⭐ BOSS App&quot; on repos</div>
                </div>
              ) : (
                <>
                  {/* Stage tabs with counts */}
                  <div className="flex gap-0.5 mb-4 bg-gray-100 p-0.5 rounded-lg overflow-x-auto shrink-0">
                    {PIPELINE_STAGES.map(stage => {
                      const count = bossApps.filter(r => (r.pipelineStage || 'discovered') === stage.stage).length;
                      const isActive = activeStage === stage.stage;
                      return (
                        <button key={stage.stage} onClick={() => setActiveStageLocal(stage.stage)}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-medium transition-all whitespace-nowrap ${isActive ? 'bg-white shadow-sm' : 'text-gray-400 hover:text-gray-600'}`}
                          style={isActive ? { borderBottom: `2px solid ${stage.color}` } : {}}>
                          <span>{stage.icon}</span>
                          <span style={isActive ? { color: stage.color } : {}}>{stage.label}</span>
                          {count > 0 && (
                            <span className="text-[9px] px-1.5 py-0.5 rounded-full font-bold" style={isActive ? { background: stage.color + '20', color: stage.color } : { background: '#f3f4f6', color: '#9ca3af' }}>{count}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Stage content — full width cards */}
                  <div className="flex-1 overflow-auto">
                    {currentStageRepos.length === 0 ? (
                      <div className="text-center py-12 text-gray-300">
                        <div className="text-3xl mb-2">{PIPELINE_STAGES.find(s => s.stage === activeStage)?.icon}</div>
                        <div className="text-sm">No components in {PIPELINE_STAGES.find(s => s.stage === activeStage)?.label}</div>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {currentStageRepos.map(repo => {
                          const stage = PIPELINE_STAGES.find(s => s.stage === activeStage)!;
                          const checklist = getChecklist(stage.stage);
                          const completed = checklist.items.filter(item => repo.checklist?.[item.key]).length;
                          const total = checklist.items.length;
                          const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
                          const nextStage = getNextStage(stage.stage);
                          let ai: any = null;
                          try { if (repo.notes?.startsWith('{')) ai = JSON.parse(repo.notes); } catch {}

                          return (
                            <div key={repo.id} className="bg-white border border-gray-200 rounded-2xl overflow-hidden hover-lift" style={{ borderTopWidth: 3, borderTopColor: stage.color, animation: 'fadeUp 0.3s var(--ease-out)' }}>
                              {/* Header */}
                              <div className="p-5">
                                <div className="flex items-start justify-between mb-3">
                                  <div>
                                    <div className="text-base font-bold tracking-tight">{repo.bossAppName || repo.name.split('/')[1]}</div>
                                    <a href={repo.url} target="_blank" rel="noopener" className="text-xs text-gray-400 hover:text-[#5DCAA5]">{repo.name} ↗</a>
                                  </div>
                                  <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-400">⭐ {repo.stars?.toLocaleString()}</span>
                                    {repo.language && <span className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-gray-500">{repo.language}</span>}
                                  </div>
                                </div>
                                <div className="text-sm text-gray-500 mb-3">{repo.description}</div>

                                {/* Progress */}
                                <div className="flex items-center gap-3 mb-4">
                                  <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: stage.color }} />
                                  </div>
                                  <span className="text-xs font-semibold" style={{ color: stage.color }}>{pct}%</span>
                                </div>

                                {/* AI Analysis */}
                                {!ai ? (
                                  <button onClick={() => analyzePipelineRepo(repo)} disabled={analyzingPipeline === repo.id}
                                    className="w-full py-2.5 rounded-xl bg-[#6B5CE7] text-white text-sm font-semibold hover:bg-[#534AB7] disabled:opacity-50 mb-3">
                                    {analyzingPipeline === repo.id ? '🤖 Analyzing...' : '🤖 AI Analyze — Get Recommendation'}
                                  </button>
                                ) : (
                                  <div className={`rounded-xl p-4 mb-3 ${ai.recommendation === 'YES_BOSS_APP' ? 'bg-green-50 border border-green-200' : ai.recommendation === 'MAYBE_WITH_CHANGES' ? 'bg-amber-50 border border-amber-200' : 'bg-red-50 border border-red-200'}`}>
                                    <div className="flex items-center gap-2 mb-2">
                                      <span className="text-xl">{ai.recommendation === 'YES_BOSS_APP' ? '✅' : ai.recommendation === 'MAYBE_WITH_CHANGES' ? '⚠️' : '❌'}</span>
                                      <span className={`text-sm font-bold ${ai.recommendation === 'YES_BOSS_APP' ? 'text-green-700' : ai.recommendation === 'MAYBE_WITH_CHANGES' ? 'text-amber-700' : 'text-red-700'}`}>
                                        {ai.recommendation === 'YES_BOSS_APP' ? 'Recommended' : ai.recommendation === 'MAYBE_WITH_CHANGES' ? 'Possible with changes' : 'Not recommended'}
                                      </span>
                                      <span className="text-xs text-gray-400 ml-auto">{ai.effort} effort · {ai.priority} priority</span>
                                    </div>
                                    <div className="text-sm text-gray-600 mb-2">{ai.recommendationReason || ai.summary}</div>
                                    <div className="grid grid-cols-3 gap-2 text-xs">
                                      {ai.strengths && <div className="text-green-700"><span className="font-semibold">Strengths:</span> {ai.strengths.join(', ')}</div>}
                                      {ai.risks && <div className="text-amber-700"><span className="font-semibold">Risks:</span> {ai.risks.join(', ')}</div>}
                                      {ai.recommendations && <div className="text-[#6B5CE7]"><span className="font-semibold">Next:</span> {ai.recommendations.join(' → ')}</div>}
                                    </div>
                                  </div>
                                )}

                                {/* Editable fields */}
                                <div className="grid grid-cols-3 gap-3 mb-3">
                                  <div>
                                    <label className="text-[10px] font-semibold text-gray-400 block mb-1">App Name</label>
                                    <input value={repo.bossAppName || ''} onChange={(e) => updateRepo(repo.id, { bossAppName: e.target.value })}
                                      className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-[#5DCAA5]" />
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-semibold text-gray-400 block mb-1">Target Studio</label>
                                    <input value={repo.targetStudio || ''} onChange={(e) => updateRepo(repo.id, { targetStudio: e.target.value })}
                                      placeholder="Motion, Build, Create..."
                                      className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-[#5DCAA5]" />
                                  </div>
                                  <div>
                                    <label className="text-[10px] font-semibold text-gray-400 block mb-1">Category</label>
                                    <select value={repo.category} onChange={(e) => updateRepo(repo.id, { category: e.target.value })}
                                      className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg outline-none">
                                      {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
                                    </select>
                                  </div>
                                </div>
                              </div>

                              {/* Actions bar */}
                              <div className="flex items-center gap-2 px-5 py-3 bg-gray-50 border-t border-gray-100">
                                {nextStage && (
                                  <button onClick={() => updateRepo(repo.id, { pipelineStage: nextStage })}
                                    className="text-xs font-semibold px-4 py-1.5 rounded-lg bg-[#5DCAA5] text-white hover:bg-[#0F8A8A]">
                                    → {PIPELINE_STAGES.find(s => s.stage === nextStage)?.icon} {PIPELINE_STAGES.find(s => s.stage === nextStage)?.label}
                                  </button>
                                )}
                                {(activeStage === 'discovered' || activeStage === 'evaluated') && (
                                  <button onClick={() => updateRepo(repo.id, { pipelineStage: 'approved' })}
                                    className="text-xs font-semibold px-3 py-1.5 rounded-lg bg-[#5DCAA5]/10 text-[#0F8A8A]">⏩ Approve</button>
                                )}
                                {activeStage !== 'discovered' && (
                                  <button onClick={() => buildApp(repo)} disabled={building === repo.id}
                                    className="text-xs font-semibold text-white bg-[#D85A30] px-3 py-1.5 rounded-lg disabled:opacity-50">
                                    {building === repo.id ? '🔨...' : '🔨 Build'}
                                  </button>
                                )}
                                {ai && <button onClick={() => analyzePipelineRepo(repo)} className="text-[10px] text-gray-400 hover:text-[#6B5CE7]">🤖 Re-analyze</button>}
                                <div className="ml-auto flex gap-1.5">
                                  <a href={repo.url} target="_blank" rel="noopener" className="text-xs text-gray-400 px-2 py-1.5 rounded-lg border border-gray-200">GitHub ↗</a>
                                  <button onClick={() => updateRepo(repo.id, { bossApp: false, pipelineStage: undefined })}
                                    className="text-xs text-red-400 px-2 py-1.5 rounded-lg border border-red-200">✕ Drop</button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })()}

        {/* ═══ MY REPOS ═══ */}
        {view === 'myrepos' && (
          <div>
            {!ghToken ? (
              <div className="text-center py-16">
                <div className="text-4xl mb-3">🔑</div>
                <div className="text-sm font-medium text-gray-700 mb-2">Connect your GitHub account</div>
                <div className="text-xs text-gray-400 mb-4 max-w-md mx-auto">Add your GitHub token to see all repositories from your personal account and organizations.</div>
                <div className="flex gap-2 justify-center">
                  <a href="https://github.com/settings/tokens/new?scopes=repo,read:org&description=BOSS+Repos" target="_blank" rel="noopener"
                    className="text-xs font-semibold text-[#6B5CE7] px-4 py-2 rounded-lg border border-[#6B5CE7]/30 hover:bg-[#6B5CE7]/5">
                    1. Create Token on GitHub ↗
                  </a>
                  <button onClick={() => {
                    const token = prompt('2. Paste your GitHub token:');
                    if (token) saveGhToken(token);
                  }} className="text-xs font-semibold text-white bg-[#5DCAA5] px-4 py-2 rounded-lg hover:bg-[#0F8A8A]">
                    2. Paste Token
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div className="flex gap-2 mb-4 items-center">
                  <Input value={myRepoFilter} onChange={(e) => setMyRepoFilter(e.target.value)}
                    placeholder="Filter repos..."
                    wrapperClassName="flex-1" size="sm" />
                  <Button onClick={fetchMyRepos} isDisabled={loadingMyRepos} isLoading={loadingMyRepos}
                    color="secondary" size="sm" iconLeading={RefreshCw01}>
                    Refresh
                  </Button>
                  <span className="text-xs text-gray-400">
                    {ghUser} {ghOrgs.length > 0 && `+ ${ghOrgs.join(', ')}`}
                  </span>
                </div>

                {loadingMyRepos ? (
                  <div className="text-center py-12 text-gray-400"><div className="w-6 h-6 border-2 border-gray-200 border-t-[#5DCAA5] rounded-full animate-spin mx-auto mb-2" />Loading repos...</div>
                ) : (
                  <div className="space-y-1.5">
                    {myRepos
                      .filter(r => !myRepoFilter || r.name.toLowerCase().includes(myRepoFilter.toLowerCase()) || r.description?.toLowerCase().includes(myRepoFilter.toLowerCase()))
                      .map((repo, i) => {
                        const inCatalog = repos.some(r => r.id === repo.id);
                        const isBoss = repo.name.startsWith('boss-') || repo.name.includes('/boss-');
                        return (
                          <div key={repo.id} className="bg-white border border-gray-200 rounded-lg px-4 py-3 flex items-center justify-between hover:border-gray-300 transition-colors"
                            style={{ animation: `fadeUp 0.2s var(--ease-out) ${Math.min(i, 20) * 0.02}s both` }}>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <a href={repo.url} target="_blank" rel="noopener" className="text-xs font-semibold hover:text-[#5DCAA5]">{repo.name}</a>
                                {repo.fork && <span className="text-[9px] px-1 py-0.5 rounded bg-[#6B5CE7]/10 text-[#6B5CE7]">fork</span>}
                                {repo.private && <span className="text-[9px] px-1 py-0.5 rounded bg-gray-100 text-gray-400">private</span>}
                                {isBoss && <span className="text-[9px] px-1 py-0.5 rounded bg-[#D85A30]/10 text-[#D85A30]">BOSS</span>}
                                <span className="text-[9px] text-gray-300">⭐{repo.stars}</span>
                                {repo.language && <span className="text-[9px] text-gray-300">{repo.language}</span>}
                              </div>
                              {repo.description && <div className="text-[10px] text-gray-400 truncate">{repo.description}</div>}
                            </div>
                            <button onClick={() => addFromSearch(repo)} disabled={inCatalog}
                              className={`text-[10px] font-semibold px-2 py-1 rounded shrink-0 ml-2 ${inCatalog ? 'bg-[#5DCAA5]/10 text-[#0F8A8A]' : 'bg-gray-100 text-gray-500 hover:bg-[#5DCAA5]/10 hover:text-[#0F8A8A]'}`}>
                              {inCatalog ? '✓' : '+ Catalog'}
                            </button>
                          </div>
                        );
                      })}
                    {myRepos.length > 0 && (
                      <div className="text-center text-[10px] text-gray-300 pt-2">
                        {myRepos.length} repos · {myRepos.filter(r => r.fork).length} forks · {myRepos.filter(r => r.name.includes('boss-')).length} BOSS repos
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* ═══ ORGANIZE ═══ */}
        {view === 'organize' && (() => {
          const groupMode = (typeof window !== 'undefined' && localStorage.getItem('boss_repos_group_mode')) || 'category';
          const setGroupMode = (m: string) => { localStorage.setItem('boss_repos_group_mode', m); setRepos(prev => [...prev]); };

          const groupedRepos: Record<string, SavedRepo[]> = {};
          repos.forEach(r => {
            let key = 'Uncategorized';
            if (groupMode === 'category') key = r.category || 'Uncategorized';
            else if (groupMode === 'status') key = STATUS_META[r.status]?.label || r.status;
            else if (groupMode === 'language') key = r.language || 'Unknown';
            else if (groupMode === 'group') key = r.group || 'Ungrouped';
            else if (groupMode === 'favorites') key = r.favorite ? '★ Favorites' : 'Other';
            else if (groupMode === 'forked') key = r.forkedAs ? '🍴 Forked' : r.status === 'forked' ? '🍴 Marked Forked' : 'Not Forked';
            if (!groupedRepos[key]) groupedRepos[key] = [];
            groupedRepos[key].push(r);
          });
          const sortedGroups = Object.entries(groupedRepos).sort(([a], [b]) => b.localeCompare(a)).sort(([, a], [, b]) => b.length - a.length);

          return (
            <div>
              {/* Group mode selector */}
              <div className="flex gap-1 mb-4 bg-gray-100 p-0.5 rounded-lg text-xs flex-wrap">
                {[
                  ['category', '🏷 Category'],
                  ['status', '📍 Status'],
                  ['language', '💻 Language'],
                  ['group', '🗂 Custom Groups'],
                  ['favorites', '★ Favorites'],
                  ['forked', '🍴 Forked'],
                ].map(([m, label]) => (
                  <button key={m} onClick={() => setGroupMode(m)}
                    className={`px-3 py-1.5 rounded-md font-medium transition-colors ${groupMode === m ? 'bg-white shadow-sm text-gray-900' : 'text-gray-500 hover:text-gray-700'}`}>
                    {label}
                  </button>
                ))}
              </div>

              {/* Stats bar */}
              <div className="flex gap-2 mb-4 text-[10px] text-gray-400 flex-wrap">
                <span>{repos.length} total</span>
                <span>·</span>
                <span className="text-[#E8C86A]">★ {repos.filter(r => r.favorite).length} favorites</span>
                <span>·</span>
                <span className="text-[#6B5CE7]">🍴 {repos.filter(r => r.status === 'forked' || r.forkedAs).length} forked</span>
                <span>·</span>
                <span className="text-[#D85A30]">⭐ {repos.filter(r => r.bossApp).length} BOSS apps</span>
                <span>·</span>
                <span>{sortedGroups.length} groups</span>
              </div>

              {repos.length === 0 ? (
                <div className="text-center py-16 text-gray-400">
                  <div className="text-4xl mb-3">🗂</div>
                  <div className="text-sm font-medium">No repos to organize yet</div>
                  <div className="text-xs mt-1">Add repos from Catalog or Search first</div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {sortedGroups.map(([group, groupRepos]) => (
                    <div key={group} className="bg-white border border-gray-200 rounded-xl overflow-hidden" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
                      <div className="px-4 py-2.5 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
                        <div className="text-xs font-bold tracking-tight text-gray-700">{group}</div>
                        <span className="text-[10px] font-semibold text-gray-400 bg-white px-2 py-0.5 rounded-full">{groupRepos.length}</span>
                      </div>
                      <div className="p-2 max-h-[400px] overflow-y-auto">
                        {groupRepos.map(r => {
                          const sm = STATUS_META[r.status];
                          return (
                            <div key={r.id} className="px-2 py-1.5 hover:bg-gray-50 rounded-md group flex items-start gap-2">
                              <button onClick={() => toggleFavorite(r.id)}
                                className={`text-sm leading-none shrink-0 mt-0.5 ${r.favorite ? 'text-[#E8C86A]' : 'text-gray-200 hover:text-[#E8C86A]'}`}>
                                {r.favorite ? '★' : '☆'}
                              </button>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5">
                                  <a href={r.url} target="_blank" rel="noopener" className="text-[11px] font-semibold text-gray-800 hover:text-[#5DCAA5] truncate">{r.name}</a>
                                  <span className="text-[8px] px-1 py-0.5 rounded shrink-0" style={{ background: sm.color + '20', color: sm.color }}>{sm.icon}</span>
                                  {r.bossApp && <span className="text-[8px] text-[#D85A30]">⭐</span>}
                                </div>
                                {r.description && <div className="text-[9px] text-gray-400 truncate">{r.description}</div>}
                                <div className="flex gap-1 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => { setEditingId(r.id); setView('catalog'); }}
                                    className="text-[9px] text-gray-400 hover:text-[#5DCAA5]">Edit</button>
                                  <button onClick={() => openForkDialog(r)}
                                    className="text-[9px] text-gray-400 hover:text-[#6B5CE7]">Fork</button>
                                  {groupMode === 'group' && (
                                    <button onClick={() => {
                                      const g = prompt('Move to group:', r.group || '');
                                      if (g !== null) updateRepo(r.id, { group: g || undefined });
                                    }} className="text-[9px] text-gray-400 hover:text-[#0F8A8A]">Move</button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

        {/* ═══ CATALOG ═══ */}
        {view === 'catalog' && (
          <div>
            {/* Add by URL */}
            <div className="flex gap-2 mb-4">
              <input
                value={addingUrl}
                onChange={(e) => setAddingUrl(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addByUrl()}
                placeholder="Paste a GitHub URL to add..."
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5] text-gray-900 placeholder:text-gray-400"
              />
              <Button
                size="sm"
                color="primary-teal"
                iconLeading={GitBranch01}
                onClick={addByUrl}
                isDisabled={addingRepo || !addingUrl.trim()}
                isLoading={addingRepo}
              >
                Add
              </Button>
            </div>

            {/* Filters */}
            <div className="flex items-center gap-2 mb-3 flex-wrap">
              <div className="flex gap-1 bg-gray-100 p-0.5 rounded-md">
                {(['all', 'boss', ...Object.keys(STATUS_META)] as (RepoStatus | 'all' | 'boss')[]).map(s => {
                  const meta = s === 'all' ? { label: 'All', icon: '📦', color: '#666' } : s === 'boss' ? { label: 'BOSS', icon: '⭐', color: '#D85A30' } : STATUS_META[s as RepoStatus];
                  const count = s === 'all' ? repos.length : s === 'boss' ? stats.bossApps : repos.filter(r => r.status === s).length;
                  return (
                    <button key={s} onClick={() => setFilter(s)}
                      className={`text-[10px] px-2 py-1 rounded font-medium ${filter === s ? 'bg-white shadow-sm' : 'text-gray-400'}`}>
                      {meta.icon} {count}
                    </button>
                  );
                })}
              </div>
              <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} size="sm" className="w-40">
                <option value="">All categories</option>
                {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Button size="xs" color="secondary" iconLeading={Cloud01} onClick={saveCatalogToCloud} isDisabled={savingToSupabase} isLoading={savingToSupabase} className="ml-auto">
                Save
              </Button>
              <Button size="xs" color="secondary" iconLeading={Cloud01} onClick={loadCatalogFromCloud}>Load</Button>
              <Select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} size="sm" className="w-32">
                <option value="addedAt">Newest</option>
                <option value="stars">Most stars</option>
                <option value="name">Name</option>
                <option value="status">Status</option>
              </Select>
            </div>

            {/* Repo list */}
            {filtered.length === 0 ? (
              <div className="text-center py-16 text-gray-400">
                <div className="text-4xl mb-3">📦</div>
                <div className="text-sm font-medium">No repos cataloged yet</div>
                <div className="text-xs mt-1">Paste a GitHub URL above or search to discover repos</div>
              </div>
            ) : (
              <div className="space-y-2">
                {filtered.map(repo => {
                  const sm = STATUS_META[repo.status];
                  const isEditing = editingId === repo.id;
                  return (
                    <div key={repo.id} className="bg-white border border-gray-200 rounded-xl p-4 group hover-lift" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
                      <div className="flex items-start justify-between mb-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <button onClick={() => toggleFavorite(repo.id)}
                              title={repo.favorite ? 'Unfavorite' : 'Favorite — track before forking'}
                              className={`text-base leading-none shrink-0 ${repo.favorite ? 'text-[#E8C86A]' : 'text-gray-200 hover:text-[#E8C86A]'}`}>
                              {repo.favorite ? '★' : '☆'}
                            </button>
                            <a href={repo.url} target="_blank" rel="noopener" className="text-sm font-semibold text-gray-900 hover:text-[#5DCAA5]">{repo.name}</a>
                            <BadgeWithDot color={sm.badgeColor} size="sm">{sm.label}</BadgeWithDot>
                            {repo.forkedAs && <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#6B5CE7]/10 text-[#6B5CE7] font-mono">🍴 {repo.forkedAs}</span>}
                            {repo.bossApp && <Badge color="orange" size="sm">BOSS App</Badge>}
                            {(() => { const s = scoreRepo(repo); return <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: GRADE_COLORS[s.grade] + '20', color: GRADE_COLORS[s.grade] }}>{s.grade} ({s.overall})</span>; })()}
                            {repo.stars > 0 && (
                              <span className="text-[10px] text-gray-400 flex items-center gap-0.5">
                                <Star01 className="size-3" />{repo.stars?.toLocaleString()}
                              </span>
                            )}
                            {repo.language && <Badge color="gray" size="sm">{repo.language}</Badge>}
                            {repo.license && <span className="text-[10px] text-gray-300">{repo.license}</span>}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">{repo.description}</div>
                          {repo.topics.length > 0 && (
                            <div className="flex gap-1 mt-1 flex-wrap">
                              {repo.topics.map(t => <span key={t} className="text-[9px] px-1.5 py-0.5 rounded bg-gray-50 text-gray-400">{t}</span>)}
                            </div>
                          )}
                          {repo.notes && <div className="text-[11px] text-[#6B5CE7] mt-1 italic">{repo.notes}</div>}
                        </div>
                        <button onClick={() => setEditingId(isEditing ? null : repo.id)}
                          className="text-xs text-gray-300 hover:text-gray-600 shrink-0 ml-2">{isEditing ? '▲' : '▼'}</button>
                      </div>

                      {/* Edit panel */}
                      {isEditing && (
                        <div className="mt-3 pt-3 border-t border-gray-100 space-y-2" style={{ animation: 'slideDown 0.2s var(--ease-out)' }}>
                          <div className="grid grid-cols-3 gap-2">
                            <div>
                              <label className="text-[10px] font-semibold text-gray-400 block mb-0.5">Status</label>
                              <Select value={repo.status} onChange={(e) => updateRepo(repo.id, { status: e.target.value as RepoStatus, evaluatedAt: new Date().toISOString() })} size="sm">
                                {Object.entries(STATUS_META).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
                              </Select>
                            </div>
                            <div>
                              <label className="text-[10px] font-semibold text-gray-400 block mb-0.5">Category</label>
                              <Select value={repo.category} onChange={(e) => updateRepo(repo.id, { category: e.target.value })} size="sm">
                                {allCategories.map(c => <option key={c} value={c}>{c}</option>)}
                              </Select>
                            </div>
                          </div>
                          <div>
                            <label className="text-[10px] font-semibold text-gray-400 block mb-0.5">Notes</label>
                            <Textarea value={repo.notes} onChange={(e) => updateRepo(repo.id, { notes: e.target.value })}
                              placeholder="Why is this interesting? How could it be used in BOSS?"
                              rows={2} />
                          </div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                              <label className="flex items-center gap-2 text-xs">
                                <input type="checkbox" checked={repo.bossApp} onChange={(e) => updateRepo(repo.id, {
                                  bossApp: e.target.checked,
                                  pipelineStage: e.target.checked ? (repo.pipelineStage || 'discovered') : undefined,
                                  bossAppName: e.target.checked ? `BOSS ${repo.name.split('/')[1]?.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) || 'App'}` : undefined,
                                  checklist: e.target.checked ? (repo.checklist || {}) : undefined,
                                })} />
                                <span className="font-semibold text-[#D85A30]">⭐ BOSS App</span>
                              </label>
                              <label className="flex items-center gap-2 text-xs">
                                <input type="checkbox" checked={compareIds.includes(repo.id)} onChange={() => toggleCompare(repo.id)} />
                                <span className="text-gray-500">⚖ Compare</span>
                              </label>
                            </div>
                            <div className="flex gap-2">
                              <button onClick={() => openForkDialog(repo)}
                                className="text-[10px] font-semibold text-[#6B5CE7] px-2 py-1 rounded border border-[#6B5CE7]/30 hover:bg-[#6B5CE7]/5">
                                🍴 Fork
                              </button>
                              <button onClick={() => removeRepo(repo.id)} className="text-[10px] text-red-400 hover:text-red-600">Remove</button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═══ SEARCH ═══ */}
        {view === 'search' && (
          <div>
            <div className="flex gap-2 mb-4">
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && search()}
                placeholder="Search GitHub repos (e.g., screen recorder, kanban board, AI agent)..."
                wrapperClassName="flex-1"
                size="md"
              />
              <Button color="primary" size="md" iconLeading={SearchSm} onClick={search} isDisabled={searching} isLoading={searching}>
                Search
              </Button>
            </div>

            {/* Quick searches */}
            {searchResults.length === 0 && !searching && (
              <div className="flex flex-wrap gap-1.5 mb-4">
                {['screen recorder open source', 'kanban board react', 'AI agent framework', 'invoice generator', 'CRM open source', 'note taking app', 'form builder react', 'video editor web', 'real-time chat', 'analytics dashboard'].map(q => (
                  <button key={q} onClick={() => { setSearchQuery(q); setTimeout(() => search(), 0); }}
                    className="text-[10px] px-2.5 py-1 rounded-lg border border-gray-200 text-gray-500 hover:border-[#5DCAA5] hover:text-[#0F8A8A]">{q}</button>
                ))}
              </div>
            )}

            {searching && <div className="text-center py-12 text-gray-400"><div className="w-6 h-6 border-2 border-gray-200 border-t-gray-900 rounded-full animate-spin mx-auto mb-2" />Searching GitHub...</div>}

            {searchResults.length > 0 && (
              <div className="space-y-2">
                {searchResults.map(repo => {
                  const inCatalog = repos.some(r => r.id === repo.id);
                  return (
                    <div key={repo.id} className="bg-white border border-gray-200 rounded-xl p-4 flex items-start justify-between hover-lift">
                      <div className="min-w-0 flex-1">
                        <a href={repo.url} target="_blank" rel="noopener" className="text-sm font-semibold text-gray-900 hover:text-[#5DCAA5]">{repo.name}</a>
                        <div className="text-xs text-gray-500 mt-0.5">{repo.description}</div>
                        <div className="flex gap-2 mt-1 text-[10px] text-gray-400">
                          <span>⭐ {repo.stars?.toLocaleString()}</span>
                          {repo.language && <span>{repo.language}</span>}
                          {repo.license && <span>{repo.license}</span>}
                        </div>
                        {repo.topics?.length > 0 && (
                          <div className="flex gap-1 mt-1 flex-wrap">
                            {repo.topics.map((t: string) => <span key={t} className="text-[9px] px-1.5 py-0.5 rounded bg-gray-50 text-gray-400">{t}</span>)}
                          </div>
                        )}
                      </div>
                      <Button
                        size="xs"
                        color={inCatalog ? 'tertiary' : 'primary-teal'}
                        onClick={() => addFromSearch(repo)}
                        isDisabled={inCatalog}
                        className="shrink-0 ml-3"
                      >
                        {inCatalog ? 'Cataloged' : '+ Catalog'}
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ═══ SUGGEST ═══ */}
        {view === 'suggest' && (
          <div>
            <div className="flex gap-2 mb-4 flex-wrap">
              <Button
                color="primary"
                size="sm"
                iconLeading={Zap01}
                onClick={getSuggestions}
                isDisabled={suggesting || repos.length === 0 || !hasKey}
                isLoading={suggesting}
                className="bg-[#6B5CE7] hover:bg-[#534AB7]"
              >
                Get AI Suggestions
              </Button>
              <Button
                color="secondary"
                size="sm"
                iconLeading={RefreshCw01}
                onClick={checkUpdates}
                isDisabled={checking || repos.length === 0}
                isLoading={checking}
              >
                {checking ? `Checking (${updates.length}/${Math.min(repos.length, 20)})...` : 'Check Updates'}
              </Button>
              <button onClick={() => setShowCatManager(!showCatManager)}
                className="px-4 py-2.5 border border-gray-200 rounded-lg text-sm font-semibold text-gray-600 hover:bg-gray-50">
                🏷 Categories
              </button>
            </div>

            {/* Category Manager */}
            {showCatManager && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4" style={{ animation: 'slideDown 0.2s var(--ease-out)' }}>
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Custom Categories</div>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {CATEGORIES.map(c => (
                    <span key={c} className="text-[10px] px-2 py-0.5 rounded bg-gray-50 text-gray-400">{c}</span>
                  ))}
                  {customCategories.map(c => (
                    <span key={c} className="text-[10px] px-2 py-0.5 rounded bg-[#5DCAA5]/10 text-[#0F8A8A] flex items-center gap-1">
                      {c}
                      <button onClick={() => setCustomCategories(prev => prev.filter(x => x !== c))} className="text-red-400 hover:text-red-600">×</button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <input value={newCategory} onChange={(e) => setNewCategory(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && newCategory.trim()) { setCustomCategories(prev => [...prev, newCategory.trim()]); setNewCategory(''); } }}
                    placeholder="New category name..."
                    className="flex-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
                  <button onClick={() => { if (newCategory.trim()) { setCustomCategories(prev => [...prev, newCategory.trim()]); setNewCategory(''); } }}
                    disabled={!newCategory.trim()}
                    className="px-3 py-1.5 bg-[#5DCAA5] text-white rounded-lg text-xs font-semibold disabled:opacity-40">Add</button>
                </div>
              </div>
            )}

            {/* AI Suggestions */}
            {suggestions.length > 0 && (
              <div className="mb-6">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">🤖 AI Recommendations ({suggestions.length})</div>
                <div className="space-y-2">
                  {suggestions.map((s, i) => (
                    <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 hover-lift" style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.05}s both` }}>
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 flex-1">
                          <a href={`https://github.com/${s.name}`} target="_blank" rel="noopener" className="text-sm font-semibold text-gray-900 hover:text-[#5DCAA5]">{s.name}</a>
                          <div className="text-xs text-[#6B5CE7] mt-0.5">{s.reason}</div>
                        </div>
                        <div className="flex gap-1.5 shrink-0 ml-2">
                          <button onClick={async () => {
                            const btn = document.activeElement as HTMLButtonElement;
                            if (btn) { btn.textContent = '...'; btn.disabled = true; }
                            try {
                              // Try exact repo first
                              let repoData = null;
                              const exactRes = await fetch(`https://api.github.com/repos/${s.name}`, {
                                headers: { Accept: 'application/vnd.github.v3+json', 'User-Agent': 'BOSS-CEO' },
                              });
                              if (exactRes.ok) {
                                const r = await exactRes.json();
                                repoData = { id: r.id, name: r.full_name, description: r.description?.slice(0, 150) || '', stars: r.stargazers_count, language: r.language, license: r.license?.spdx_id || null, url: r.html_url, topics: r.topics?.slice(0, 5) || [], updatedAt: r.updated_at };
                              } else {
                                // Fallback to search
                                const searchRes = await fetch(`/api/github?q=${encodeURIComponent(s.searchQuery || s.name)}`);
                                const searchData = await searchRes.json();
                                repoData = searchData.repos?.[0];
                              }
                              if (repoData) {
                                addFromSearch(repoData);
                                if (btn) { btn.textContent = '✓ Added'; }
                              } else {
                                alert('Repo not found on GitHub');
                                if (btn) { btn.textContent = '+ Add'; btn.disabled = false; }
                              }
                            } catch {
                              alert('Failed to fetch repo');
                              if (btn) { btn.textContent = '+ Add'; btn.disabled = false; }
                            }
                          }}
                            className="text-xs font-semibold text-white bg-[#5DCAA5] px-3 py-1 rounded-lg hover:bg-[#0F8A8A]">
                            + Add
                          </button>
                          <button onClick={() => { setSearchQuery(s.searchQuery || s.name); setView('search'); setTimeout(() => search(), 100); }}
                            className="text-xs font-semibold text-gray-500 px-2 py-1 rounded-lg border border-gray-200 hover:border-gray-300">
                            🔍
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {!suggesting && suggestions.length === 0 && repos.length > 0 && (
              <div className="text-center py-8 text-gray-400 text-sm">
                Click &quot;Get AI Suggestions&quot; to get recommendations based on your {repos.length} cataloged repos
              </div>
            )}
            {repos.length === 0 && (
              <div className="text-center py-8 text-gray-400 text-sm">
                Catalog some repos first, then AI will suggest similar ones
              </div>
            )}

            {/* Update results */}
            {updates.length > 0 && (
              <div>
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">🔄 Update Check Results</div>
                <div className="space-y-1">
                  {updates.map((u, i) => (
                    <div key={i} className={`flex items-center justify-between px-3 py-2 rounded-lg text-xs ${u.changed ? 'bg-amber-50' : 'bg-gray-50'}`}>
                      <span className="font-semibold">{u.repo.name}</span>
                      <div className="flex items-center gap-2">
                        {u.changed ? (
                          <span className="text-amber-600">⭐ {u.repo.stars} → {u.newStars} ({u.newStars > u.repo.stars ? '+' : ''}{u.newStars - u.repo.stars})</span>
                        ) : (
                          <span className="text-green-600">✓ Up to date</span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ═══ TRENDING ═══ */}
        {view === 'trending' && (
          <div>
            <div className="flex gap-2 mb-4 items-center">
              <select value={trendingPeriod} onChange={(e) => setTrendingPeriod(e.target.value)}
                className="text-sm border border-gray-200 rounded-lg px-3 py-2 outline-none">
                <option value="daily">Today</option>
                <option value="weekly">This Week</option>
                <option value="monthly">This Month</option>
              </select>
              <select value={trendingLang} onChange={(e) => setTrendingLang(e.target.value)}
                className="text-sm border border-gray-200 rounded-lg px-3 py-2 outline-none">
                <option value="">All Languages</option>
                {['TypeScript', 'JavaScript', 'Python', 'Rust', 'Go', 'Swift', 'Kotlin', 'Ruby', 'Java', 'C#'].map(l => (
                  <option key={l} value={l}>{l}</option>
                ))}
              </select>
              <button onClick={fetchTrending} disabled={trendingLoading}
                className="px-4 py-2 bg-[#D85A30] text-white rounded-lg text-sm font-semibold hover:bg-[#b94820] disabled:opacity-40">
                {trendingLoading ? '...' : '🔥 Fetch Trending'}
              </button>
            </div>
            {trendingRepos.length > 0 && (
              <div className="space-y-2">
                {trendingRepos.map((repo, i) => {
                  const inCatalog = repos.some(r => r.id === repo.id);
                  const score = scoreRepo({ ...repo, updatedAt: repo.updatedAt || new Date().toISOString() });
                  return (
                    <div key={repo.id} className="bg-white border border-gray-200 rounded-xl p-4 hover-lift flex items-start justify-between" style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.04}s both` }}>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-gray-300 font-mono w-5">#{i + 1}</span>
                          <a href={repo.url} target="_blank" rel="noopener" className="text-sm font-semibold hover:text-[#5DCAA5]">{repo.name}</a>
                          <span className="text-[10px] font-bold px-1.5 py-0.5 rounded" style={{ background: GRADE_COLORS[score.grade] + '20', color: GRADE_COLORS[score.grade] }}>{score.grade}</span>
                        </div>
                        <div className="text-xs text-gray-500 mt-0.5">{repo.description}</div>
                        <div className="flex gap-2 mt-1 text-[10px] text-gray-400">
                          <span>⭐ {repo.stars?.toLocaleString()}</span>
                          {repo.language && <span>{repo.language}</span>}
                          {repo.license && <span>{repo.license}</span>}
                        </div>
                      </div>
                      <button onClick={() => addFromSearch(repo)} disabled={inCatalog}
                        className={`text-xs font-semibold px-3 py-1.5 rounded-lg shrink-0 ml-2 ${inCatalog ? 'bg-[#5DCAA5]/10 text-[#0F8A8A]' : 'bg-[#5DCAA5] text-white hover:bg-[#0F8A8A]'}`}>
                        {inCatalog ? '✓' : '+ Add'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            {!trendingLoading && trendingRepos.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <div className="text-4xl mb-2">🔥</div>
                <div className="text-sm">Click &quot;Fetch Trending&quot; to see what&apos;s hot on GitHub</div>
              </div>
            )}
          </div>
        )}

        {/* ═══ COMPARE ═══ */}
        {view === 'compare' && (
          <div>
            {compareIds.length === 0 ? (
              <div className="text-center py-12 text-gray-400">
                <div className="text-4xl mb-2">⚖</div>
                <div className="text-sm">Select 2-4 repos to compare from the Catalog (check the Compare box)</div>
              </div>
            ) : (
              <div>
                <div className="text-xs text-gray-400 mb-3">Comparing {compareIds.length} repos</div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-2 px-3 text-gray-400 font-semibold">Metric</th>
                        {compareIds.map(id => {
                          const repo = repos.find(r => r.id === id);
                          return <th key={id} className="text-left py-2 px-3 font-semibold">{repo?.name.split('/')[1] || '?'}</th>;
                        })}
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        { label: 'Stars', key: 'stars', fmt: (r: SavedRepo) => '⭐ ' + r.stars.toLocaleString() },
                        { label: 'Language', key: 'language', fmt: (r: SavedRepo) => r.language || '-' },
                        { label: 'License', key: 'license', fmt: (r: SavedRepo) => r.license || 'None' },
                        { label: 'Last Updated', key: 'updatedAt', fmt: (r: SavedRepo) => new Date(r.updatedAt).toLocaleDateString() },
                        { label: 'Topics', key: 'topics', fmt: (r: SavedRepo) => r.topics.join(', ') || '-' },
                        { label: 'Status', key: 'status', fmt: (r: SavedRepo) => STATUS_META[r.status].icon + ' ' + STATUS_META[r.status].label },
                        { label: 'Category', key: 'category', fmt: (r: SavedRepo) => r.category },
                        { label: 'BOSS App', key: 'bossApp', fmt: (r: SavedRepo) => r.bossApp ? '⭐ Yes' : 'No' },
                        { label: 'Quality Score', key: 'score', fmt: (r: SavedRepo) => { const s = scoreRepo(r); return `${s.grade} (${s.overall}/100)`; } },
                        { label: 'Popularity', key: 'pop', fmt: (r: SavedRepo) => scoreRepo(r).popularity + '/25' },
                        { label: 'Maintenance', key: 'maint', fmt: (r: SavedRepo) => scoreRepo(r).maintenance + '/25' },
                        { label: 'Documentation', key: 'doc', fmt: (r: SavedRepo) => scoreRepo(r).documentation + '/25' },
                        { label: 'Flags', key: 'flags', fmt: (r: SavedRepo) => scoreRepo(r).flags.join(', ') || 'None ✓' },
                      ].map(row => (
                        <tr key={row.key} className="border-b border-gray-50">
                          <td className="py-2 px-3 text-gray-400 font-semibold">{row.label}</td>
                          {compareIds.map(id => {
                            const repo = repos.find(r => r.id === id);
                            return <td key={id} className="py-2 px-3">{repo ? row.fmt(repo) : '-'}</td>;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button onClick={() => setCompareIds([])} className="text-xs text-gray-400 hover:text-gray-600 mt-3">Clear comparison</button>
              </div>
            )}
          </div>
        )}

        {/* ═══ STATS ═══ */}
        {view === 'stats' && (
          <div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
              {[
                { label: 'Total', value: stats.total, color: '#1a1a1a' },
                { label: 'BOSS Apps', value: stats.bossApps, color: '#D85A30' },
                { label: 'Forked', value: stats.forked, color: '#6B5CE7' },
                { label: 'Integrated', value: stats.integrated, color: '#0F8A8A' },
              ].map(s => (
                <div key={s.label} className="bg-white border border-gray-200 rounded-xl p-4 text-center">
                  <div className="text-2xl font-bold" style={{ color: s.color }}>{s.value}</div>
                  <div className="text-xs text-gray-400 mt-0.5">{s.label}</div>
                </div>
              ))}
            </div>

            {/* Pipeline */}
            <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">Pipeline</div>
              <div className="flex gap-1">
                {Object.entries(STATUS_META).map(([status, meta]) => {
                  const count = repos.filter(r => r.status === status).length;
                  const pct = stats.total > 0 ? (count / stats.total) * 100 : 0;
                  return (
                    <div key={status} className="flex-1 text-center">
                      <div className="h-8 rounded-md mb-1 flex items-end justify-center" style={{ background: meta.color + '20' }}>
                        <div className="w-full rounded-md" style={{ background: meta.color, height: `${Math.max(pct, 5)}%`, minHeight: 4 }} />
                      </div>
                      <div className="text-[10px] font-bold" style={{ color: meta.color }}>{count}</div>
                      <div className="text-[9px] text-gray-400">{meta.label}</div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Languages */}
            {stats.languages.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-4 mb-4">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Languages</div>
                <div className="flex flex-wrap gap-1.5">
                  {stats.languages.map(l => {
                    const count = repos.filter(r => r.language === l).length;
                    return <span key={l} className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-gray-600">{l} ({count})</span>;
                  })}
                </div>
              </div>
            )}

            {/* Categories */}
            {stats.categories.length > 0 && (
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Categories</div>
                <div className="flex flex-wrap gap-1.5">
                  {stats.categories.map(c => {
                    const count = repos.filter(r => r.category === c).length;
                    return <span key={c} className="text-[10px] px-2 py-0.5 rounded bg-gray-100 text-gray-600">{c} ({count})</span>;
                  })}
                </div>
              </div>
            )}
          </div>
        )}
        {/* GitHub Token Setup — bottom of page */}
        <div className="mt-6 pt-4 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs text-gray-400">
              {ghUser ? (
                <span className="text-[#5DCAA5]">✓ GitHub: {ghUser} {ghOrgs.length > 0 && `(${ghOrgs.join(', ')})`}</span>
              ) : (
                <span>No GitHub token — fork features disabled</span>
              )}
            </div>
            <div className="flex gap-2">
              {!ghToken ? (
                <div className="flex gap-1.5">
                  <a href="https://github.com/settings/tokens/new?scopes=repo,read:org&description=BOSS+Repos" target="_blank" rel="noopener"
                    className="text-[10px] font-semibold text-[#6B5CE7] px-2 py-1 rounded border border-[#6B5CE7]/30 hover:bg-[#6B5CE7]/5">
                    1. Create Token on GitHub ↗
                  </a>
                  <button onClick={() => {
                    const token = prompt('2. Paste your GitHub token here:');
                    if (token) saveGhToken(token);
                  }} className="text-[10px] font-semibold text-[#5DCAA5] px-2 py-1 rounded border border-[#5DCAA5]/30 hover:bg-[#5DCAA5]/5">
                    2. Paste Token
                  </button>
                </div>
              ) : (
                <button onClick={async () => { await vaultRemoveToken(); setGhToken(''); setGhUser(''); setGhOrgs([]); }}
                  className="text-[10px] text-gray-400 hover:text-red-400">Disconnect</button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ═══ FORK DIALOG MODAL ═══ */}
      {forkingRepo && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => !forking && setForkingRepo(null)}>
          <div className="bg-white rounded-2xl w-full max-w-lg" onClick={(e) => e.stopPropagation()} style={{ animation: 'fadeUp 0.2s var(--ease-out)' }}>
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">🍴 Fork Repository</h3>
                  <p className="text-xs text-gray-500 mt-0.5">{forkingRepo.name} → your GitHub</p>
                </div>
                <button onClick={() => !forking && setForkingRepo(null)} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
              </div>
            </div>

            <div className="p-6 space-y-4">
              {/* Target org */}
              <div>
                <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block mb-1.5">Fork To</label>
                <select value={forkOrg} onChange={(e) => setForkOrg(e.target.value)}
                  className="w-full text-sm px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-[#5DCAA5]">
                  <option value="">👤 {ghUser} (personal)</option>
                  {ghOrgs.map(org => (
                    <option key={org} value={org}>🏢 {org} (organization)</option>
                  ))}
                </select>
              </div>

              {/* Prefix selector */}
              <div>
                <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block mb-1.5">Category Prefix</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {FORK_PREFIXES.map(p => (
                    <button key={p.value} onClick={() => {
                      setForkPrefix(p.value);
                      setForkName(generateForkName(p.value, forkingRepo.name.split('/')[1]));
                    }}
                      className={`text-[10px] px-2 py-2 rounded-lg border text-left transition-colors ${forkPrefix === p.value ? 'border-[#6B5CE7] bg-[#6B5CE7]/5' : 'border-gray-200 hover:border-gray-300'}`}>
                      <div className="font-semibold">{p.icon} {p.label}</div>
                      <div className="text-gray-400 text-[9px] mt-0.5">{p.description}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Final name */}
              <div>
                <label className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider block mb-1.5">Fork Name</label>
                <input value={forkName} onChange={(e) => setForkName(e.target.value)}
                  placeholder="boss-apps-example"
                  className="w-full text-sm font-mono px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-[#5DCAA5]" />
                <div className="text-[10px] text-gray-400 mt-1">
                  Will be created as: <span className="font-mono font-semibold text-[#6B5CE7]">{forkOrg || ghUser}/{forkName || '...'}</span>
                </div>
              </div>
            </div>

            <div className="flex gap-2 justify-end px-6 py-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
              <button onClick={() => setForkingRepo(null)} disabled={forking}
                className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-500 hover:bg-white">
                Cancel
              </button>
              <button onClick={executeFork} disabled={forking || !forkName.trim()}
                className="px-5 py-2 bg-[#6B5CE7] text-white rounded-lg text-sm font-semibold hover:bg-[#534AB7] disabled:opacity-50">
                {forking ? '🍴 Forking...' : '🍴 Fork Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ BUILD RESULT MODAL ═══ */}
      {showBuildResult && buildResult && (
        <div className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShowBuildResult(null)}>
          <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-auto" onClick={(e) => e.stopPropagation()}>
            <div className="p-6 border-b border-gray-100">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">🔨 Build Result: {buildResult.appName}</h3>
                  <p className="text-xs text-gray-500">Route: /{buildResult.routeName} — Generated page code ready to deploy</p>
                </div>
                <button onClick={() => setShowBuildResult(null)} className="text-gray-400 hover:text-gray-600 text-lg">✕</button>
              </div>
            </div>

            {/* Tabs: Code / Deploy Instructions / Preview */}
            <div className="p-4">
              {/* Generated code */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-gray-400 uppercase">Generated Page Code</span>
                  <div className="flex gap-2">
                    <button onClick={() => navigator.clipboard.writeText(buildResult.pageCode)}
                      className="text-[10px] font-semibold text-[#5DCAA5] hover:underline">📋 Copy Code</button>
                    <button onClick={() => navigator.clipboard.writeText(generateDeployInstructions(buildResult))}
                      className="text-[10px] font-semibold text-[#6B5CE7] hover:underline">📋 Copy Deploy Guide</button>
                  </div>
                </div>
                <pre className="bg-[#0d1117] text-[#e6edf3] rounded-xl p-4 text-xs font-mono overflow-auto max-h-[350px] whitespace-pre-wrap leading-relaxed">{buildResult.pageCode}</pre>
              </div>

              {/* Dock + Homepage entries */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <div className="text-[10px] font-semibold text-gray-400 uppercase mb-1">Add to Dock</div>
                  <pre className="bg-gray-50 text-gray-700 rounded-lg p-2 text-[10px] font-mono">{buildResult.dockEntry}</pre>
                </div>
                <div>
                  <div className="text-[10px] font-semibold text-gray-400 uppercase mb-1">Add to Homepage</div>
                  <pre className="bg-gray-50 text-gray-700 rounded-lg p-2 text-[10px] font-mono">{buildResult.homepageEntry}</pre>
                </div>
              </div>

              {/* Database Migration */}
              {buildResult.needsDB && buildResult.migration && (
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-semibold text-gray-400 uppercase">Database Migration</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-600 font-semibold">Requires SQL</span>
                    </div>
                    <button onClick={() => navigator.clipboard.writeText(buildResult.migration!)}
                      className="text-[10px] font-semibold text-[#5DCAA5] hover:underline">📋 Copy SQL</button>
                  </div>
                  <pre className="bg-[#1e1e2e] text-[#89b4fa] rounded-xl p-4 text-xs font-mono overflow-auto max-h-[200px] whitespace-pre-wrap leading-relaxed">{buildResult.migration}</pre>
                  <p className="text-[10px] text-gray-400 mt-1">Run this in Supabase SQL Editor before deploying</p>
                </div>
              )}

              {/* API Route */}
              {buildResult.apiRoutes && (
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[10px] font-semibold text-gray-400 uppercase">API Route — app/api/{buildResult.routeName}/route.ts</span>
                    <button onClick={() => navigator.clipboard.writeText(buildResult.apiRoutes!)}
                      className="text-[10px] font-semibold text-[#5DCAA5] hover:underline">📋 Copy</button>
                  </div>
                  <pre className="bg-[#0d1117] text-[#e6edf3] rounded-xl p-4 text-xs font-mono overflow-auto max-h-[200px] whitespace-pre-wrap leading-relaxed">{buildResult.apiRoutes}</pre>
                </div>
              )}

              {!buildResult.needsDB && (
                <div className="text-[10px] text-green-600 bg-green-50 rounded-lg px-3 py-2 mb-4">
                  ✅ No database tables needed — uses browser storage or existing boss_projects table
                </div>
              )}

              {/* Generated files summary */}
              <div className="mb-4">
                <div className="text-[10px] font-semibold text-gray-400 uppercase mb-1">Generated Files ({buildResult.files.length})</div>
                <div className="flex flex-wrap gap-1.5">
                  {buildResult.files.map((f, i) => (
                    <span key={i} className="text-[10px] px-2 py-0.5 rounded bg-gray-50 text-gray-600 font-mono">{f.path}</span>
                  ))}
                </div>
              </div>

              {/* Documentation */}
              <div className="mb-4">
                <div className="flex items-center justify-between mb-1">
                  <span className="text-[10px] font-semibold text-gray-400 uppercase">Documentation (auto-generated)</span>
                  <button onClick={() => navigator.clipboard.writeText(buildResult.documentation)}
                    className="text-[10px] font-semibold text-[#5DCAA5] hover:underline">📋 Copy Docs</button>
                </div>
                <pre className="bg-gray-50 text-gray-700 rounded-xl p-4 text-[11px] font-mono overflow-auto max-h-[200px] whitespace-pre-wrap leading-relaxed">{buildResult.documentation}</pre>
              </div>

              {/* Preview */}
              <div className="mb-4">
                <div className="text-[10px] font-semibold text-gray-400 uppercase mb-1">Live Preview</div>
                <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 border-b border-gray-200">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                    <span className="ml-2 text-[10px] text-gray-400 font-mono">boss.ceo/{buildResult.routeName}</span>
                  </div>
                  <iframe
                    srcDoc={`<!DOCTYPE html><html><head><script src="https://cdn.tailwindcss.com"><\/script><script src="https://unpkg.com/react@18/umd/react.production.min.js"><\/script><script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"><\/script><script src="https://unpkg.com/@babel/standalone/babel.min.js"><\/script><style>body{font-family:DM Sans,system-ui,sans-serif;margin:0;background:#FAFAF8}</style></head><body><div id="root"></div><script type="text/babel">${buildResult.pageCode.replace(/import .+from .+;?\n?/g, '').replace(/export default /g, 'const __App = ')}\ntry{ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(__App))}catch(e){document.getElementById('root').innerHTML='<pre style=\"color:red;padding:20px\">'+e.message+'</pre>'}<\/script></body></html>`}
                    className="w-full border-none"
                    style={{ height: 400 }}
                    sandbox="allow-scripts"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2 justify-end border-t border-gray-100 pt-4">
                <button onClick={() => setShowBuildResult(null)}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-500">
                  ← Back (Don&apos;t Deploy)
                </button>
                <button onClick={() => {
                  // Save as draft — store build result, advance to "configured" (not deployed)
                  const repo = repos.find(r => r.id === showBuildResult);
                  if (repo) {
                    updateRepo(repo.id, { pipelineStage: 'configured' });
                    // Store build result in notes for later
                    const existing = repo.notes?.startsWith('{') ? JSON.parse(repo.notes) : {};
                    updateRepo(repo.id, { notes: JSON.stringify({ ...existing, buildDraft: { files: buildResult.files.map(f => ({ path: f.path, type: f.type })), savedAt: new Date().toISOString() } }) });
                  }
                  alert('Saved as draft. You can deploy later from the pipeline.');
                  setShowBuildResult(null);
                }} className="px-4 py-2 border border-[#E8C86A] text-[#BA7517] rounded-lg text-sm font-semibold bg-[#E8C86A]/10">
                  📝 Save Draft
                </button>
                <button onClick={() => {
                  navigator.clipboard.writeText(buildResult.pageCode);
                  alert('Code copied!');
                }} className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-semibold text-gray-600">
                  📋 Copy Code
                </button>
                <button onClick={() => {
                  if (!confirm(`Ready to deploy ${buildResult.appName}?\n\nThis will:\n${buildResult.files.map(f => '• Create ' + f.path).join('\n')}\n${buildResult.needsDB ? '• Requires running SQL migration\n' : ''}• Add to dock + homepage\n\nProceed?`)) return;
                  const instructions = generateDeployInstructions(buildResult);
                  navigator.clipboard.writeText(instructions);
                  alert('✅ Deploy guide copied!\n\nFollow the steps to complete deployment.');
                  const repo = repos.find(r => r.id === showBuildResult);
                  if (repo) updateRepo(repo.id, { pipelineStage: 'deployed' });
                  setShowBuildResult(null);
                }} className="px-4 py-2 bg-[#D85A30] text-white rounded-lg text-sm font-bold hover:bg-[#b94820]">
                  🚀 Approve & Deploy
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
