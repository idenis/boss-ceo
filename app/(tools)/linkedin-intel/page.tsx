'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAnthropicKey } from '@/lib/use-anthropic-key';
import type { IntelPost, IntelAnalysis, SavedSearch, LeadDiscovery, CompetitorIntel, TrendingTopic, TopicSuggestion } from '@/lib/intel/types';
import { Button } from '@/components/ui/button';
import { Badge, BadgeWithDot } from '@/components/ui/badge';
import { Avatar } from '@/components/ui/avatar';
import { FeaturedIcon } from '@/components/ui/featured-icon';
import { Input } from '@/components/ui/input';
import {
  SearchLg,
  Save01,
  Download01,
  RefreshCcw01,
  TrendUp01,
  UserCheck01,
  Bookmark,
  BookmarkCheck,
} from '@untitledui/icons';

// ── Icon stubs for icons not in @untitledui/icons ────────────────────────────
function Brain01({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
      <path d="M9.5 2A2.5 2.5 0 017 4.5v1A2.5 2.5 0 014.5 8H4a2 2 0 00-2 2v2a2 2 0 002 2h.5A2.5 2.5 0 017 16.5v1A2.5 2.5 0 009.5 20h5a2.5 2.5 0 002.5-2.5v-1a2.5 2.5 0 012.5-2.5H20a2 2 0 002-2v-2a2 2 0 00-2-2h-.5A2.5 2.5 0 0117 5.5v-1A2.5 2.5 0 0014.5 2h-5z" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const TEAL = '#5DCAA5';
const DARK = '#0F8A8A';

// ── Category colors ──────────────────────────────────────
const CATEGORY_COLORS: Record<string, string> = {
  'AI/Tech': '#6B5CE7',
  'Business': '#0F8A8A',
  'Leadership': '#D85A30',
  'Industry': '#2563EB',
  'Skills': '#059669',
};

const CATEGORY_GRADIENTS: Record<string, string> = {
  'AI/Tech': 'from-[#6B5CE7]/5 to-[#6B5CE7]/10',
  'Business': 'from-[#0F8A8A]/5 to-[#0F8A8A]/10',
  'Leadership': 'from-[#D85A30]/5 to-[#D85A30]/10',
  'Industry': 'from-[#2563EB]/5 to-[#2563EB]/10',
  'Skills': 'from-[#059669]/5 to-[#059669]/10',
};

const SUGGESTION_TYPE_STYLES: Record<string, { color: string; label: string; icon: string }> = {
  related: { color: '#0F8A8A', label: 'Related', icon: '→' },
  contrarian: { color: '#D85A30', label: 'Contrarian', icon: '↔' },
  emerging: { color: '#6B5CE7', label: 'Emerging', icon: '↑' },
  dark_horse: { color: '#2563EB', label: 'Dark Horse', icon: '★' },
};

const quickTopics = ['AI Agents', 'SaaS Pricing', 'Remote Work', 'Startup Funding', 'Product-Led Growth'];
const typeFilters = [
  { key: 'all', label: 'All Posts' },
  { key: 'article', label: 'Articles' },
  { key: 'pulse', label: 'Thought Leadership' },
  { key: 'company', label: 'Company Updates' },
];
const timeFilters = [
  { key: 'all', label: 'All Time' },
  { key: '24h', label: 'Past 24h' },
  { key: 'week', label: 'Past Week' },
  { key: 'month', label: 'Past Month' },
];
const tabs = [
  { key: 'content', label: 'Content', icon: '📋' },
  { key: 'intelligence', label: 'Intelligence', icon: '🧠' },
  { key: 'competitive', label: 'Competitive', icon: '🏆' },
  { key: 'leads', label: 'Leads', icon: '👤' },
  { key: 'saved', label: 'Saved', icon: '💾' },
];

// ── localStorage helpers ──────────────────────────────────
function getSavedSearches(): SavedSearch[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem('boss_intel_saved') || '[]');
  } catch { return []; }
}

function setSavedSearches(searches: SavedSearch[]) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('boss_intel_saved', JSON.stringify(searches));
}

function getSearchCount(): number {
  if (typeof window === 'undefined') return 0;
  return parseInt(localStorage.getItem('boss_intel_search_count') || '0', 10);
}

function incrementSearchCount(): number {
  const count = getSearchCount() + 1;
  localStorage.setItem('boss_intel_search_count', count.toString());
  return count;
}

// ── Sentiment color helper ────────────────────────────────
function sentimentColor(s: string) {
  if (s === 'positive') return '#22c55e';
  if (s === 'negative') return '#ef4444';
  return '#a3a3a3';
}

function sentimentLabel(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ── Post type badge ───────────────────────────────────────
function TypeBadge({ type }: { type: string }) {
  const colorMap: Record<string, 'blue' | 'purple' | 'warning' | 'success' | 'gray'> = {
    post: 'blue',
    article: 'purple',
    pulse: 'warning',
    company: 'success',
  };
  return (
    <Badge color={colorMap[type] || 'gray'} size="sm" shape="pill">
      {type}
    </Badge>
  );
}

// ── Skeleton loader ───────────────────────────────────────
function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse bg-gray-200 rounded ${className || ''}`} />;
}

function AnalysisSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-20 w-full" />
      <div className="grid grid-cols-3 gap-3">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-16 w-full" />
      <div className="grid grid-cols-2 gap-3">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
      <Skeleton className="h-20 w-3/4" />
    </div>
  );
}

function TrendingSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
      {Array.from({ length: 10 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-gray-100 p-4 space-y-2">
          <Skeleton className="h-3 w-12" />
          <Skeleton className="h-5 w-full" />
          <Skeleton className="h-2 w-3/4" />
          <Skeleton className="h-3 w-20 mt-1" />
        </div>
      ))}
    </div>
  );
}

// ── Trending Score Bar ───────────────────────────────────
function TrendingBar({ score, color }: { score: number; color: string }) {
  return (
    <div className="h-1.5 w-full bg-gray-100 rounded-full overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-1000 ease-out"
        style={{
          width: `${score}%`,
          backgroundColor: color,
        }}
      />
    </div>
  );
}

// ── Trending Topic Card ──────────────────────────────────
function TrendingCard({
  topic,
  category,
  score,
  sampleTitle,
  postCount,
  index,
  onClick,
}: TrendingTopic & { index: number; onClick: () => void }) {
  const color = CATEGORY_COLORS[category] || '#6B7280';
  const gradient = CATEGORY_GRADIENTS[category] || 'from-gray-50 to-gray-100';
  return (
    <button
      onClick={onClick}
      className={`text-left bg-gradient-to-br ${gradient} border border-gray-200/80 rounded-xl p-4 hover:border-gray-300 hover:shadow-sm transition-all group`}
      style={{ animation: `fadeUp 0.4s var(--ease-out) ${index * 0.05}s both` }}
    >
      <div className="flex items-center justify-between mb-2">
        <span
          className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
          style={{ color, backgroundColor: color + '15' }}
        >
          {category}
        </span>
        <span className="text-[9px] text-gray-400 font-medium">{postCount} posts</span>
      </div>
      <div className="text-sm font-bold text-gray-800 group-hover:text-gray-900 mb-1.5 leading-tight">
        {topic}
      </div>
      <TrendingBar score={score} color={color} />
      {sampleTitle && (
        <div className="text-[10px] text-gray-400 mt-2 line-clamp-2 leading-relaxed">
          "{sampleTitle}"
        </div>
      )}
    </button>
  );
}

// ── Suggestion Chip ──────────────────────────────────────
function SuggestionChip({
  suggestion,
  onClick,
}: {
  suggestion: TopicSuggestion;
  onClick: () => void;
}) {
  const style = SUGGESTION_TYPE_STYLES[suggestion.type] || SUGGESTION_TYPE_STYLES.related;
  return (
    <button
      onClick={onClick}
      className="text-left bg-white border border-gray-200 rounded-lg p-3 hover:border-gray-300 hover:shadow-sm transition-all group"
    >
      <div className="flex items-center gap-1.5 mb-1">
        <span
          className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded"
          style={{ color: style.color, backgroundColor: style.color + '15' }}
        >
          {style.icon} {style.label}
        </span>
      </div>
      <div className="text-xs font-semibold text-gray-800 group-hover:text-gray-900 mb-0.5">
        {suggestion.topic}
      </div>
      <div className="text-[10px] text-gray-400 leading-relaxed line-clamp-2">
        {suggestion.reason}
      </div>
    </button>
  );
}

// ── Main Component ────────────────────────────────────────
export default function IntelPage() {
  const [query, setQuery] = useState('');
  const [posts, setPosts] = useState<IntelPost[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchedTopic, setSearchedTopic] = useState('');
  const [activeTab, setActiveTab] = useState('content');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [typeFilter, setTypeFilter] = useState('all');
  const [timeFilter, setTimeFilter] = useState('all');
  const [savedSearches, setSavedSearchesState] = useState<SavedSearch[]>([]);
  const [searchCount, setSearchCount] = useState(0);

  // AI Analysis state
  const [analysis, setAnalysis] = useState<IntelAnalysis | null>(null);
  const [analysisLoading, setAnalysisLoading] = useState(false);
  const [analysisError, setAnalysisError] = useState('');

  // Competitive state
  const [competitors, setCompetitors] = useState('');
  const [competitiveData, setCompetitiveData] = useState<any>(null);
  const [competitiveLoading, setCompetitiveLoading] = useState(false);

  // Leads state
  const [leadsData, setLeadsData] = useState<any>(null);
  const [leadsLoading, setLeadsLoading] = useState(false);

  // Bookmarked posts
  const [bookmarkedIds, setBookmarkedIds] = useState<Set<string>>(new Set());

  // Trending state
  const [trendingTopics, setTrendingTopics] = useState<TrendingTopic[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const [trendingCategories, setTrendingCategories] = useState<string[]>([]);
  const [activeCategory, setActiveCategory] = useState('');

  // AI Suggestions state
  const [suggestions, setSuggestions] = useState<TopicSuggestion[]>([]);
  const [suggestionsLoading, setSuggestionsLoading] = useState(false);

  // Auth
  const { user, hasKey, loading: authLoading } = useAnthropicKey();
  const inputRef = useRef<HTMLInputElement>(null);

  // ── Fetch Trending Topics ────────────────────────────────
  const fetchTrending = useCallback(async (category?: string, refresh?: boolean) => {
    setTrendingLoading(true);
    try {
      const saved = getSavedSearches().map((s) => s.topic).join(',');
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (saved) params.set('saved', saved);
      if (refresh) params.set('refresh', 'true');
      const res = await fetch(`/api/intel/linkedin/trending?${params}`);
      const data = await res.json();
      if (data.trending) setTrendingTopics(data.trending);
      if (data.categories) setTrendingCategories(data.categories);
    } catch (err) {
      console.error('Trending fetch failed:', err);
    }
    setTrendingLoading(false);
  }, []);

  // ── Fetch AI Suggestions ───────────────────────────────
  const fetchSuggestions = useCallback(async (topic: string) => {
    if (!user || !hasKey) return;
    setSuggestionsLoading(true);
    setSuggestions([]);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { setSuggestionsLoading(false); return; }
      const saved = getSavedSearches().map((s) => s.topic);
      const res = await fetch('/api/intel/linkedin/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session.access_token,
        },
        body: JSON.stringify({ topic, savedSearches: saved }),
      });
      const data = await res.json();
      if (data.suggestions) setSuggestions(data.suggestions);
    } catch (err) {
      console.error('Suggestions fetch failed:', err);
    }
    setSuggestionsLoading(false);
  }, [user, hasKey]);

  // Load saved searches + fetch trending on mount
  useEffect(() => {
    setSavedSearchesState(getSavedSearches());
    setSearchCount(getSearchCount());
    fetchTrending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Search ──────────────────────────────────────────────
  const search = useCallback(async (topic?: string) => {
    const searchTopic = (topic || query).trim();
    if (!searchTopic || loading) return;

    setLoading(true);
    setPosts([]);
    setAnalysis(null);
    setCompetitiveData(null);
    setLeadsData(null);
    setAnalysisError('');
    setSuggestions([]);
    setSearchedTopic(searchTopic);
    setActiveTab('content');

    try {
      const params = new URLSearchParams({
        topic: searchTopic,
        time: timeFilter,
        type: typeFilter,
        _t: Date.now().toString(), // cache-buster
      });
      const res = await fetch(`/api/intel/linkedin/search?${params}`);
      const data = await res.json();

      if (data.error) {
        console.error('Search error:', data.error);
        setPosts([]);
      } else {
        setPosts(data.posts || []);
        // Auto-save to search history
        autoSaveHistory(searchTopic, (data.posts || []).length);
        // Auto-fetch AI suggestions in background
        fetchSuggestions(searchTopic);
      }

      const count = incrementSearchCount();
      setSearchCount(count);
    } catch (err: any) {
      console.error('Search failed:', err);
      setPosts([]);
    }

    setLoading(false);
  }, [query, timeFilter, typeFilter, loading]);

  // ── AI Analysis ─────────────────────────────────────────
  const runAnalysis = async () => {
    if (!user) { alert('Sign in at boss.ceo/settings to use AI Analysis'); return; }
    if (!hasKey) { alert('Add your Anthropic API key at boss.ceo/settings'); return; }
    if (posts.length === 0) { alert('Search for a topic first'); return; }

    setAnalysisLoading(true);
    setAnalysis(null);
    setAnalysisError('');
    setActiveTab('intelligence');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/intel/linkedin/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session!.access_token,
        },
        body: JSON.stringify({ topic: searchedTopic, posts, mode: 'intelligence' }),
      });
      const data = await res.json();
      if (data.error) {
        setAnalysisError(typeof data.error === 'string' ? data.error : JSON.stringify(data.error));
      } else if (data.analysis) {
        setAnalysis(data.analysis);
      }
    } catch (err: any) {
      setAnalysisError(err.message);
    }
    setAnalysisLoading(false);
  };

  // ── Competitive Analysis ────────────────────────────────
  const runCompetitive = async () => {
    if (!user || !hasKey) { alert('Sign in and add API key at boss.ceo/settings'); return; }
    if (!competitors.trim()) { alert('Enter competitor names first'); return; }

    setCompetitiveLoading(true);
    setCompetitiveData(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/intel/linkedin/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session!.access_token,
        },
        body: JSON.stringify({
          topic: searchedTopic,
          posts,
          mode: 'competitive',
          competitors: competitors.split(',').map((c) => c.trim()).filter(Boolean),
        }),
      });
      const data = await res.json();
      if (data.analysis) setCompetitiveData(data.analysis);
    } catch (err: any) {
      console.error(err);
    }
    setCompetitiveLoading(false);
  };

  // ── Lead Discovery ──────────────────────────────────────
  const runLeads = async () => {
    if (!user || !hasKey) { alert('Sign in and add API key at boss.ceo/settings'); return; }
    if (posts.length === 0) { alert('Search for a topic first'); return; }

    setLeadsLoading(true);
    setLeadsData(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch('/api/intel/linkedin/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + session!.access_token,
        },
        body: JSON.stringify({ topic: searchedTopic, posts, mode: 'leads' }),
      });
      const data = await res.json();
      if (data.analysis) setLeadsData(data.analysis);
    } catch (err: any) {
      console.error(err);
    }
    setLeadsLoading(false);
  };

  // ── Bookmark toggle ─────────────────────────────────────
  const toggleBookmark = (id: string) => {
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  // ── Save search (with history + change tracking) ─────────
  const saveSearch = () => {
    if (!searchedTopic || posts.length === 0) return;
    const existing = getSavedSearches();
    const idx = existing.findIndex((s) => s.topic.toLowerCase() === searchedTopic.toLowerCase());
    const prev = idx >= 0 ? existing[idx] : null;
    const historyEntry = { date: new Date().toISOString(), count: posts.length };
    const entry: SavedSearch = {
      topic: searchedTopic,
      lastSearched: new Date().toISOString(),
      resultCount: posts.length,
      previousResultCount: prev?.resultCount,
      results: posts.slice(0, 10),
      searchHistory: [...(prev?.searchHistory || []).slice(-19), historyEntry],
    };
    if (idx >= 0) existing[idx] = entry;
    else existing.unshift(entry);
    setSavedSearches(existing);
    setSavedSearchesState(existing);
  };

  // ── Auto-save search history ────────────────────────────
  const autoSaveHistory = (topic: string, count: number) => {
    if (!topic || count === 0) return;
    const history: { topic: string; date: string; count: number }[] = JSON.parse(localStorage.getItem('boss_intel_history') || '[]');
    history.unshift({ topic, date: new Date().toISOString(), count });
    localStorage.setItem('boss_intel_history', JSON.stringify(history.slice(0, 50)));
  };

  // ── Re-run all saved searches ───────────────────────────
  const [rerunningAll, setRerunningAll] = useState(false);
  const rerunAllSaved = async () => {
    setRerunningAll(true);
    const existing = getSavedSearches();
    for (const s of existing) {
      try {
        const res = await fetch(`/api/intel/linkedin/search?topic=${encodeURIComponent(s.topic)}&time=all&type=all`);
        if (res.ok) {
          const data = await res.json();
          const idx = existing.findIndex((x) => x.topic === s.topic);
          if (idx >= 0) {
            const historyEntry = { date: new Date().toISOString(), count: data.posts?.length || 0 };
            existing[idx] = {
              ...existing[idx],
              previousResultCount: existing[idx].resultCount,
              resultCount: data.posts?.length || 0,
              lastSearched: new Date().toISOString(),
              results: (data.posts || []).slice(0, 10),
              searchHistory: [...(existing[idx].searchHistory || []).slice(-19), historyEntry],
            };
          }
        }
      } catch { /* continue with next */ }
    }
    setSavedSearches(existing);
    setSavedSearchesState(existing);
    setRerunningAll(false);
  };

  // ── Delete saved search ─────────────────────────────────
  const deleteSaved = (topic: string) => {
    const existing = getSavedSearches().filter((s) => s.topic !== topic);
    setSavedSearches(existing);
    setSavedSearchesState(existing);
  };

  // ── Export leads as CSV ─────────────────────────────────
  const exportLeadsCSV = () => {
    if (!leadsData?.leads) return;
    const header = 'Name,Role,Company,Relevance Score,Context\n';
    const rows = leadsData.leads
      .map((l: LeadDiscovery) => `"${l.name}","${l.role || ''}","${l.company || ''}","${l.relevanceScore}","${l.context}"`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `boss-intel-leads-${searchedTopic.replace(/\s+/g, '-')}.csv`;
    a.click();
  };

  // ── Sidebar stats ───────────────────────────────────────
  const topAuthor = posts.length > 0
    ? Object.entries(posts.reduce((acc, p) => { acc[p.author] = (acc[p.author] || 0) + 1; return acc; }, {} as Record<string, number>))
      .sort((a, b) => b[1] - a[1])[0]?.[0] || '-'
    : '-';

  const avgEngagement = posts.length > 0
    ? Math.round(posts.reduce((sum, p) => sum + (p.engagement?.likes || 0) + (p.engagement?.comments || 0), 0) / posts.length)
    : 0;

  const sentimentDistribution = analysis?.sentiment || null;
  const dominantSentiment = sentimentDistribution
    ? Object.entries(sentimentDistribution).sort((a, b) => (b[1] as number) - (a[1] as number))[0][0]
    : null;

  const hasResults = posts.length > 0 || searchedTopic;
  const showUpgradeNudge = searchCount >= 5;

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-screen-2xl mx-auto px-6 py-6">

        {/* ── Header / Search ──────────────────────────── */}
        {!hasResults && (
          <div className="text-center pt-8 pb-6" style={{ animation: 'fadeUp 0.4s var(--ease-out)' }}>
            <div className="text-5xl mb-4">📡</div>
            <h1 className="text-2xl md:text-3xl font-bold tracking-tight mb-2">
              BOSS <span className="text-[#0A66C2]">LinkedIn Intel</span>
            </h1>
            <p className="text-sm text-gray-400 max-w-md mx-auto">
              Discover what the world is saying on LinkedIn. Topic intelligence, sentiment analysis, competitive insights, and lead discovery.
            </p>
          </div>
        )}

        {/* Search bar with auto-suggestions */}
        <div className={`relative ${hasResults ? 'mb-4' : 'mb-3 max-w-2xl mx-auto'}`}>
          <div className="flex gap-2 bg-white rounded-xl border border-gray-200 p-1.5 shadow-sm focus-within:border-[#5DCAA5] focus-within:shadow-md transition-all">
            <div className="flex items-center flex-1 gap-2 px-2">
              <SearchLg className="size-4 text-gray-400 shrink-0" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') { search(); setShowSuggestions(false); }
                  if (e.key === 'Escape') setShowSuggestions(false);
                }}
                onFocus={() => query.length > 0 && setShowSuggestions(true)}
                placeholder="Enter a topic to discover LinkedIn intelligence..."
                className="flex-1 outline-none text-[15px] py-2 bg-transparent"
              />
            </div>
            <Button
              color="primary"
              size="md"
              iconLeading={SearchLg}
              isDisabled={loading || !query.trim()}
              isLoading={loading}
              onClick={() => { search(); setShowSuggestions(false); }}
            >
              {loading ? 'Searching...' : 'Search'}
            </Button>
          </div>
          {/* Auto-suggestion dropdown */}
          {showSuggestions && query.length > 0 && (() => {
            const q = query.toLowerCase();
            const history: { topic: string }[] = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('boss_intel_history') || '[]') : [];
            const savedMatches = savedSearches.filter(s => s.topic.toLowerCase().includes(q)).slice(0, 3);
            const historyMatches = history.filter(h => h.topic.toLowerCase().includes(q) && !savedMatches.some(s => s.topic === h.topic)).slice(0, 3);
            const trendingMatches = trendingTopics.filter(t => t.topic.toLowerCase().includes(q) && !savedMatches.some(s => s.topic === t.topic)).slice(0, 3);
            const quickMatches = quickTopics.filter(t => t.toLowerCase().includes(q) && !savedMatches.some(s => s.topic === t)).slice(0, 2);
            const hasAny = savedMatches.length + historyMatches.length + trendingMatches.length + quickMatches.length > 0;
            if (!hasAny) return null;
            return (
              <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-20 overflow-hidden" style={{ animation: 'fadeUp 0.15s var(--ease-out)' }}>
                {savedMatches.length > 0 && (
                  <div className="px-3 pt-2 pb-1">
                    <div className="text-[9px] font-bold uppercase text-gray-400 mb-1">Saved</div>
                    {savedMatches.map(s => (
                      <button key={s.topic} onClick={() => { setQuery(s.topic); search(s.topic); setShowSuggestions(false); }}
                        className="w-full text-left px-2 py-1.5 text-sm text-gray-700 hover:bg-[#5DCAA5]/5 rounded-md flex items-center gap-2">
                        <span className="text-[#5DCAA5]">★</span> {s.topic} <span className="text-[10px] text-gray-300 ml-auto">{s.resultCount} posts</span>
                      </button>
                    ))}
                  </div>
                )}
                {historyMatches.length > 0 && (
                  <div className="px-3 pt-1 pb-1">
                    <div className="text-[9px] font-bold uppercase text-gray-400 mb-1">Recent</div>
                    {historyMatches.map((h, i) => (
                      <button key={i} onClick={() => { setQuery(h.topic); search(h.topic); setShowSuggestions(false); }}
                        className="w-full text-left px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-50 rounded-md flex items-center gap-2">
                        <span className="text-gray-300">↺</span> {h.topic}
                      </button>
                    ))}
                  </div>
                )}
                {trendingMatches.length > 0 && (
                  <div className="px-3 pt-1 pb-2">
                    <div className="text-[9px] font-bold uppercase text-gray-400 mb-1">Trending</div>
                    {trendingMatches.map(t => (
                      <button key={t.topic} onClick={() => { setQuery(t.topic); search(t.topic); setShowSuggestions(false); }}
                        className="w-full text-left px-2 py-1.5 text-sm text-gray-600 hover:bg-gray-50 rounded-md flex items-center gap-2">
                        <span className="text-orange-400">🔥</span> {t.topic} <span className="text-[10px] text-gray-300 ml-auto">{t.category}</span>
                      </button>
                    ))}
                  </div>
                )}
                {quickMatches.length > 0 && (
                  <div className="px-3 pt-1 pb-2 border-t border-gray-100">
                    {quickMatches.map(t => (
                      <button key={t} onClick={() => { setQuery(t); search(t); setShowSuggestions(false); }}
                        className="w-full text-left px-2 py-1.5 text-sm text-gray-500 hover:bg-gray-50 rounded-md">
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>

        {/* Quick topics */}
        {!hasResults && (
          <div className="flex flex-wrap gap-1.5 justify-center mb-6" style={{ animation: 'fadeUp 0.5s var(--ease-out) 0.1s both' }}>
            {quickTopics.map((t) => (
              <button
                key={t}
                onClick={() => { setQuery(t); search(t); }}
                className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:border-[#0F8A8A] hover:text-[#0F8A8A] transition-colors"
              >
                {t}
              </button>
            ))}
          </div>
        )}

        {/* Filters */}
        {hasResults && !loading && (
          <div className="flex flex-wrap items-center gap-2 mb-4" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
            <div className="flex gap-1">
              {typeFilters.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setTypeFilter(f.key)}
                  className={`text-[11px] px-2.5 py-1 rounded-full font-medium transition-colors ${
                    typeFilter === f.key
                      ? 'bg-[#0F8A8A] text-white'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="w-px h-4 bg-gray-200" />
            <div className="flex gap-1">
              {timeFilters.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setTimeFilter(f.key)}
                  className={`text-[11px] px-2.5 py-1 rounded-full font-medium transition-colors ${
                    timeFilter === f.key
                      ? 'bg-[#5DCAA5] text-white'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
            <div className="ml-auto flex gap-1.5">
              <Button
                color="secondary"
                size="xs"
                iconLeading={Save01}
                onClick={saveSearch}
              >
                Save
              </Button>
              <Button
                color="tertiary"
                size="xs"
                iconLeading={RefreshCcw01}
                onClick={() => search()}
              >
                Refresh
              </Button>
            </div>
          </div>
        )}

        {/* Loading state */}
        {loading && (
          <div className="flex flex-col items-center py-20 gap-3" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
            <div className="w-7 h-7 border-2 border-gray-200 border-t-[#0F8A8A] rounded-full animate-spin" />
            <span className="text-sm text-gray-500">Scanning LinkedIn for <strong>{query || searchedTopic}</strong>...</span>
            <div className="flex gap-1.5 mt-2">
              {['Searching Google', 'Parsing results', 'Extracting data'].map((s, i) => (
                <span key={s} className={`text-[10px] px-2 py-0.5 rounded-full ${i === 0 ? 'bg-[#0F8A8A]/10 text-[#0F8A8A]' : 'bg-gray-100 text-gray-400'}`}>{s}</span>
              ))}
            </div>
          </div>
        )}

        {/* Results Dashboard */}
        {hasResults && !loading && (
          <div className="flex gap-6" style={{ animation: 'fadeUp 0.4s var(--ease-out)' }}>
            {/* Main content area */}
            <div className="flex-1 min-w-0">
              {/* Tabs */}
              <div className="flex gap-1 mb-4 border-b border-gray-200 pb-px overflow-x-auto">
                {tabs.map((t) => (
                  <button
                    key={t.key}
                    onClick={() => setActiveTab(t.key)}
                    className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-t-lg transition-colors whitespace-nowrap ${
                      activeTab === t.key
                        ? 'bg-white border border-gray-200 border-b-white text-[#0F8A8A] -mb-px'
                        : 'text-gray-400 hover:text-gray-600'
                    }`}
                  >
                    <span>{t.icon}</span>
                    {t.label}
                    {t.key === 'saved' && savedSearches.length > 0 && (
                      <span className="text-[9px] bg-gray-200 text-gray-500 px-1.5 py-0.5 rounded-full ml-0.5">{savedSearches.length}</span>
                    )}
                  </button>
                ))}
              </div>

              {/* ── Tab: Content Feed ──────────────────── */}
              {activeTab === 'content' && (
                <div>
                  {posts.length === 0 ? (
                    <div className="text-center py-16 text-gray-400">
                      <div className="text-3xl mb-3">📭</div>
                      <div className="text-sm font-medium">No posts found for this topic</div>
                      <div className="text-xs mt-1 text-gray-300">Try a different topic or broaden your filters</div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {posts.map((post, i) => (
                        <div
                          key={post.id}
                          className="bg-white border border-gray-200 rounded-xl p-4 hover-lift hover:border-[#5DCAA5]"
                          style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.04}s both` }}
                        >
                          <div className="flex items-start justify-between gap-3 mb-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <Avatar
                                initials={post.author.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                                size="sm"
                              />
                              <div className="min-w-0">
                                <div className="text-sm font-semibold truncate">{post.author}</div>
                                <div className="flex items-center gap-1 text-[11px] text-gray-400 truncate">
                                  {(post as any).authorTitle && <span>{(post as any).authorTitle}</span>}
                                  {(post as any).authorTitle && (post as any).company && <span className="text-gray-300">at</span>}
                                  {(post as any).company && <span className="text-[#0A66C2] font-medium">{(post as any).company}</span>}
                                  {!(post as any).authorTitle && !(post as any).company && post.date && <span>{post.date}</span>}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <TypeBadge type={post.type} />
                              <button
                                onClick={() => toggleBookmark(post.id)}
                                className={`p-1 rounded transition-colors ${
                                  bookmarkedIds.has(post.id)
                                    ? 'text-amber-500'
                                    : 'text-gray-300 hover:text-gray-500'
                                }`}
                                aria-label="Bookmark post"
                              >
                                {bookmarkedIds.has(post.id)
                                  ? <BookmarkCheck className="size-4" />
                                  : <Bookmark className="size-4" />
                                }
                              </button>
                            </div>
                          </div>
                          <h3 className="text-[13px] font-semibold leading-snug mb-1 line-clamp-2">
                            {post.title}
                          </h3>
                          {post.snippet && (
                            <p className="text-xs text-gray-500 leading-relaxed line-clamp-3 mb-2">
                              {post.snippet}
                            </p>
                          )}
                          <div className="flex items-center justify-between">
                            <a
                              href={post.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] font-semibold text-[#0F8A8A] hover:underline"
                            >
                              View on LinkedIn →
                            </a>
                            {post.engagement && (post.engagement.likes || post.engagement.comments) && (
                              <div className="flex gap-2 text-[10px] text-gray-400">
                                {post.engagement.likes && <span>♡ {post.engagement.likes}</span>}
                                {post.engagement.comments && <span>💬 {post.engagement.comments}</span>}
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* AI Analyze CTA at bottom of content */}
                  {posts.length > 0 && !analysis && (
                    <div className="mt-4 p-5 bg-gradient-to-r from-[#0F8A8A]/5 to-[#5DCAA5]/5 rounded-xl border border-[#5DCAA5]/20 text-center">
                      <div className="flex justify-center mb-3">
                        <FeaturedIcon icon={Brain01} color="brand" size="md" theme="light" />
                      </div>
                      <div className="text-sm font-semibold mb-1">Ready for deeper insights?</div>
                      <div className="text-xs text-gray-500 mb-4">AI will analyze all {posts.length} posts for themes, sentiment, and opportunities.</div>
                      <Button
                        color="primary"
                        size="md"
                        iconLeading={Brain01}
                        isLoading={analysisLoading}
                        isDisabled={analysisLoading}
                        onClick={runAnalysis}
                      >
                        Run AI Intelligence Report
                      </Button>
                      {!user && <div className="text-[10px] text-gray-400 mt-2">Requires sign-in and API key</div>}
                    </div>
                  )}

                  {/* ── Related Topics (inline, visible on mobile) ── */}
                  {posts.length > 0 && (suggestions.length > 0 || suggestionsLoading) && (
                    <div className="mt-4 lg:hidden" style={{ animation: 'fadeUp 0.4s var(--ease-out)' }}>
                      <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Explore Related</div>
                      {suggestionsLoading ? (
                        <div className="grid grid-cols-2 gap-2">
                          {Array.from({ length: 4 }).map((_, i) => (
                            <Skeleton key={i} className="h-20" />
                          ))}
                        </div>
                      ) : (
                        <div className="grid grid-cols-2 gap-2">
                          {suggestions.slice(0, 6).map((s, i) => (
                            <SuggestionChip
                              key={i}
                              suggestion={s}
                              onClick={() => { setQuery(s.topic); search(s.topic); }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: Intelligence Report ───────────── */}
              {activeTab === 'intelligence' && (
                <div>
                  {!analysis && !analysisLoading && !analysisError && (
                    <div className="text-center py-16">
                      <div className="flex justify-center mb-4">
                        <FeaturedIcon icon={Brain01} color="brand" size="xl" theme="light" />
                      </div>
                      <div className="text-sm font-medium text-gray-500 mb-3">AI Intelligence Report</div>
                      <div className="text-xs text-gray-400 mb-5 max-w-sm mx-auto">
                        Analyze {posts.length > 0 ? `${posts.length} discovered posts` : 'LinkedIn posts'} for sentiment, themes, trending angles, and content opportunities.
                      </div>
                      <Button
                        color="primary"
                        size="md"
                        iconLeading={Brain01}
                        isDisabled={analysisLoading || posts.length === 0}
                        onClick={runAnalysis}
                      >
                        Generate Report
                      </Button>
                      {posts.length === 0 && (
                        <div className="text-[10px] text-gray-400 mt-2">Search for a topic first</div>
                      )}
                    </div>
                  )}

                  {analysisLoading && <AnalysisSkeleton />}

                  {analysisError && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-700">
                      <strong>Analysis failed:</strong> {analysisError}
                    </div>
                  )}

                  {analysis && (
                    <div className="space-y-4" style={{ animation: 'fadeUp 0.4s var(--ease-out)' }}>
                      {/* Summary */}
                      <div className="bg-white border border-gray-200 rounded-xl p-5">
                        <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Topic Summary</div>
                        <p className="text-sm text-gray-700 leading-relaxed">{analysis.summary}</p>
                      </div>

                      {/* Sentiment Breakdown */}
                      <div className="bg-white border border-gray-200 rounded-xl p-5">
                        <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Sentiment Breakdown</div>
                        <div className="flex gap-4 mb-3">
                          {(['positive', 'neutral', 'negative'] as const).map((s) => (
                            <div key={s} className="flex-1 text-center">
                              <div className="text-2xl font-bold" style={{ color: sentimentColor(s) }}>
                                {analysis.sentiment[s]}%
                              </div>
                              <div className="text-[11px] text-gray-500 capitalize">{s}</div>
                            </div>
                          ))}
                        </div>
                        <div className="flex h-3 rounded-full overflow-hidden bg-gray-100">
                          <div
                            className="transition-all duration-700"
                            style={{ width: `${analysis.sentiment.positive}%`, backgroundColor: '#22c55e' }}
                          />
                          <div
                            className="transition-all duration-700"
                            style={{ width: `${analysis.sentiment.neutral}%`, backgroundColor: '#a3a3a3' }}
                          />
                          <div
                            className="transition-all duration-700"
                            style={{ width: `${analysis.sentiment.negative}%`, backgroundColor: '#ef4444' }}
                          />
                        </div>
                      </div>

                      {/* Key Themes */}
                      <div className="bg-white border border-gray-200 rounded-xl p-5">
                        <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Key Themes</div>
                        <div className="flex flex-wrap gap-2">
                          {analysis.themes.map((theme, i) => (
                            <span
                              key={i}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border"
                              style={{
                                fontSize: `${Math.max(11, Math.min(15, 10 + theme.count))}px`,
                                borderColor: `${TEAL}40`,
                                backgroundColor: `${TEAL}10`,
                                color: DARK,
                              }}
                            >
                              {theme.name}
                              <span className="text-[9px] opacity-60">({theme.count})</span>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Two-column: Top Voices + Trending Angles */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {/* Top Voices */}
                        <div className="bg-white border border-gray-200 rounded-xl p-5">
                          <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Top Voices</div>
                          <div className="space-y-2">
                            {analysis.topVoices.map((voice, i) => (
                              <div key={i} className="flex items-center gap-2.5">
                                <div className="w-7 h-7 rounded-full bg-[#6B5CE7]/10 flex items-center justify-center text-[10px] font-bold text-[#6B5CE7] shrink-0">
                                  {i + 1}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <div className="text-xs font-semibold truncate">{voice.name}</div>
                                  {voice.role && <div className="text-[10px] text-gray-400 truncate">{voice.role}</div>}
                                </div>
                                <div className="text-[10px] text-gray-400 shrink-0">{voice.mentions} mentions</div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Trending Angles */}
                        <div className="bg-white border border-gray-200 rounded-xl p-5">
                          <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Trending Angles</div>
                          <div className="space-y-2">
                            {analysis.trendingAngles.map((angle, i) => (
                              <div key={i} className="flex items-start gap-2">
                                <span className="text-[#5DCAA5] font-bold text-xs mt-0.5">▲</span>
                                <span className="text-xs text-gray-700 leading-relaxed">{angle}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Content Gaps */}
                      <div className="bg-white border border-gray-200 rounded-xl p-5">
                        <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Content Gaps — Opportunities</div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {analysis.contentGaps.map((gap, i) => (
                            <div key={i} className="flex items-start gap-2 bg-amber-50/50 rounded-lg px-3 py-2">
                              <span className="text-amber-500 text-xs mt-0.5">◆</span>
                              <span className="text-xs text-gray-700 leading-relaxed">{gap}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Engagement Strategy */}
                      <div className="bg-white border border-gray-200 rounded-xl p-5">
                        <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Recommended Engagement Strategy</div>
                        <div className="space-y-2">
                          {analysis.engagementStrategy.map((rec, i) => (
                            <div key={i} className="flex items-start gap-2">
                              <span className="w-5 h-5 rounded-full bg-[#0F8A8A]/10 flex items-center justify-center text-[10px] font-bold text-[#0F8A8A] shrink-0 mt-0.5">
                                {i + 1}
                              </span>
                              <span className="text-xs text-gray-700 leading-relaxed">{rec}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Best Times */}
                      {analysis.bestTimes && analysis.bestTimes.length > 0 && (
                        <div className="bg-white border border-gray-200 rounded-xl p-5">
                          <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Best Posting Times</div>
                          <div className="flex flex-wrap gap-2">
                            {analysis.bestTimes.map((time, i) => (
                              <span key={i} className="text-xs px-3 py-1.5 rounded-full bg-[#5DCAA5]/10 text-[#0F8A8A] font-medium">
                                {time}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: Competitive Intel ──────────────── */}
              {activeTab === 'competitive' && (
                <div>
                  <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Competitor Analysis</div>
                    <p className="text-xs text-gray-500 mb-3">Enter competitor company names to compare their LinkedIn activity on "{searchedTopic}".</p>
                    <div className="flex gap-2">
                      <Input
                        value={competitors}
                        onChange={(e) => setCompetitors(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && runCompetitive()}
                        placeholder="e.g., Salesforce, HubSpot, Pipedrive"
                        wrapperClassName="flex-1"
                        size="sm"
                      />
                      <Button
                        onClick={runCompetitive}
                        isDisabled={competitiveLoading || !competitors.trim()}
                        isLoading={competitiveLoading}
                        color="primary"
                        size="sm"
                      >
                        Analyze
                      </Button>
                    </div>
                  </div>

                  {competitiveLoading && <AnalysisSkeleton />}

                  {!competitiveData && !competitiveLoading && (
                    <div className="text-center py-12 text-gray-400">
                      <div className="text-3xl mb-3">🏆</div>
                      <div className="text-sm font-medium">Enter competitors to see their positioning</div>
                      <div className="text-xs mt-1 text-gray-300">AI compares their LinkedIn activity on this topic</div>
                    </div>
                  )}

                  {competitiveData && (
                    <div className="space-y-4" style={{ animation: 'fadeUp 0.4s var(--ease-out)' }}>
                      {/* Market Overview */}
                      {competitiveData.marketOverview && (
                        <div className="bg-white border border-gray-200 rounded-xl p-5">
                          <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">Market Overview</div>
                          <p className="text-sm text-gray-700 leading-relaxed">{competitiveData.marketOverview}</p>
                        </div>
                      )}

                      {/* Competitor Cards */}
                      {competitiveData.competitors?.map((comp: any, i: number) => (
                        <div key={i} className="bg-white border border-gray-200 rounded-xl p-5">
                          <div className="flex items-center justify-between mb-2">
                            <h3 className="text-sm font-bold">{comp.company}</h3>
                            <span
                              className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                              style={{
                                backgroundColor: sentimentColor(comp.sentiment) + '15',
                                color: sentimentColor(comp.sentiment),
                              }}
                            >
                              {sentimentLabel(comp.sentiment)}
                            </span>
                          </div>
                          <p className="text-xs text-gray-600 mb-2 leading-relaxed">{comp.summary}</p>
                          <div className="flex flex-wrap gap-1.5">
                            {comp.themes?.map((theme: string, j: number) => (
                              <span key={j} className="text-[10px] px-2 py-0.5 rounded-full bg-[#6B5CE7]/10 text-[#6B5CE7]">
                                {theme}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}

                      {/* Opportunities & Threats */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {competitiveData.opportunities && (
                          <div className="bg-white border border-gray-200 rounded-xl p-5">
                            <div className="text-xs font-bold uppercase tracking-wider text-green-500 mb-3">Opportunities</div>
                            <div className="space-y-2">
                              {competitiveData.opportunities.map((o: string, i: number) => (
                                <div key={i} className="flex items-start gap-2">
                                  <span className="text-green-500 text-xs mt-0.5">+</span>
                                  <span className="text-xs text-gray-700">{o}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                        {competitiveData.threats && (
                          <div className="bg-white border border-gray-200 rounded-xl p-5">
                            <div className="text-xs font-bold uppercase tracking-wider text-red-500 mb-3">Threats</div>
                            <div className="space-y-2">
                              {competitiveData.threats.map((t: string, i: number) => (
                                <div key={i} className="flex items-start gap-2">
                                  <span className="text-red-500 text-xs mt-0.5">!</span>
                                  <span className="text-xs text-gray-700">{t}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: Lead Discovery ─────────────────── */}
              {activeTab === 'leads' && (
                <div>
                  {!leadsData && !leadsLoading && (
                    <div className="text-center py-12">
                      <div className="text-4xl mb-3">👤</div>
                      <div className="text-sm font-medium text-gray-500 mb-3">Lead Discovery</div>
                      <div className="text-xs text-gray-400 mb-4 max-w-sm mx-auto">
                        Extract potential leads from post authors and commenters. Get names, roles, companies, and relevance scores.
                      </div>
                      <button
                        onClick={runLeads}
                        disabled={leadsLoading || posts.length === 0}
                        className="bg-[#D85A30] text-white rounded-lg px-5 py-2 text-sm font-semibold hover:bg-[#b94820] transition-colors disabled:opacity-50"
                      >
                        Discover Leads
                      </button>
                      {posts.length === 0 && (
                        <div className="text-[10px] text-gray-400 mt-2">Search for a topic first</div>
                      )}
                    </div>
                  )}

                  {leadsLoading && <AnalysisSkeleton />}

                  {leadsData && (
                    <div className="space-y-4" style={{ animation: 'fadeUp 0.4s var(--ease-out)' }}>
                      {/* Summary */}
                      <div className="flex items-center justify-between bg-white border border-gray-200 rounded-xl p-4">
                        <div>
                          <div className="text-sm font-bold">{leadsData.totalIdentified || leadsData.leads?.length || 0} leads identified</div>
                          {leadsData.recommendedOutreach && (
                            <div className="text-xs text-gray-500 mt-1">{leadsData.recommendedOutreach}</div>
                          )}
                        </div>
                        <Button
                          color="primary-teal"
                          size="xs"
                          iconLeading={Download01}
                          onClick={exportLeadsCSV}
                        >
                          Export CSV
                        </Button>
                      </div>

                      {/* Top companies */}
                      {leadsData.topCompanies && leadsData.topCompanies.length > 0 && (
                        <div className="flex flex-wrap gap-1.5">
                          {leadsData.topCompanies.map((c: string, i: number) => (
                            <span key={i} className="text-[10px] px-2.5 py-1 rounded-full bg-[#D85A30]/10 text-[#D85A30] font-medium">{c}</span>
                          ))}
                        </div>
                      )}

                      {/* Lead cards */}
                      <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                        {leadsData.leads?.map((lead: LeadDiscovery, i: number) => (
                          <div key={i} className="flex items-center justify-between px-4 py-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                            <div className="flex items-center gap-3 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-[#D85A30]/10 flex items-center justify-center text-sm font-bold text-[#D85A30] shrink-0">
                                {lead.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-semibold truncate">{lead.name}</div>
                                <div className="text-[11px] text-gray-400 truncate">
                                  {lead.role}{lead.company ? ` at ${lead.company}` : ''}
                                </div>
                                <div className="text-[10px] text-gray-300 truncate mt-0.5">{lead.context}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 ml-3">
                              <div
                                className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                                style={{
                                  backgroundColor: lead.relevanceScore >= 80 ? '#22c55e15' : lead.relevanceScore >= 50 ? '#eab30815' : '#a3a3a315',
                                  color: lead.relevanceScore >= 80 ? '#22c55e' : lead.relevanceScore >= 50 ? '#eab308' : '#a3a3a3',
                                }}
                              >
                                {lead.relevanceScore}%
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: Saved Searches + History ─────────── */}
              {activeTab === 'saved' && (
                <div>
                  {/* Re-run All button */}
                  {savedSearches.length > 1 && (
                    <div className="flex justify-end mb-3">
                      <button
                        onClick={rerunAllSaved}
                        disabled={rerunningAll}
                        className="text-xs px-3 py-1.5 rounded-md bg-[#0F8A8A] text-white font-semibold hover:bg-[#0a7070] transition-colors disabled:opacity-50"
                      >
                        {rerunningAll ? 'Checking all...' : `Re-run All (${savedSearches.length})`}
                      </button>
                    </div>
                  )}

                  {savedSearches.length === 0 ? (
                    <div className="text-center py-16 text-gray-400">
                      <div className="text-3xl mb-3">💾</div>
                      <div className="text-sm font-medium">No saved searches</div>
                      <div className="text-xs mt-1 text-gray-300">Search for a topic and click &quot;Save Search&quot; to track it over time</div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {savedSearches.map((s, i) => {
                        const ago = getTimeAgo(s.lastSearched);
                        const diff = s.previousResultCount !== undefined ? s.resultCount - s.previousResultCount : null;
                        return (
                          <div
                            key={i}
                            className="bg-white border border-gray-200 rounded-xl p-4 hover-lift hover:border-[#5DCAA5]"
                            style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.04}s both` }}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <div className="text-sm font-semibold">{s.topic}</div>
                                {diff !== null && diff > 0 && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-green-50 text-green-600 font-semibold">
                                    +{diff} new
                                  </span>
                                )}
                                {diff !== null && diff < 0 && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-red-50 text-red-400 font-semibold">
                                    {diff}
                                  </span>
                                )}
                                {diff === 0 && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-50 text-gray-400">
                                    No change
                                  </span>
                                )}
                              </div>
                              <div className="flex gap-1.5">
                                <button
                                  onClick={() => { setQuery(s.topic); search(s.topic); }}
                                  className="text-xs px-3 py-1.5 rounded-md bg-[#0F8A8A] text-white font-semibold hover:bg-[#0a7070] transition-colors"
                                >
                                  Re-run
                                </button>
                                <button
                                  onClick={() => deleteSaved(s.topic)}
                                  className="text-xs px-2 py-1.5 rounded-md border border-gray-200 text-gray-400 hover:text-red-500 hover:border-red-200 transition-colors"
                                >
                                  ✕
                                </button>
                              </div>
                            </div>
                            <div className="text-[11px] text-gray-400">
                              {s.resultCount} posts · Last checked {ago}
                              {s.searchHistory && s.searchHistory.length > 1 && (
                                <span className="ml-2 text-gray-300">· {s.searchHistory.length} checks</span>
                              )}
                            </div>
                            {/* Mini trend sparkline */}
                            {s.searchHistory && s.searchHistory.length > 1 && (
                              <div className="flex items-end gap-0.5 mt-2 h-5">
                                {s.searchHistory.slice(-10).map((h, hi) => {
                                  const max = Math.max(...s.searchHistory!.slice(-10).map(x => x.count), 1);
                                  const height = Math.max((h.count / max) * 20, 2);
                                  return (
                                    <div
                                      key={hi}
                                      className="w-3 rounded-sm bg-[#5DCAA5]/60"
                                      style={{ height: `${height}px` }}
                                      title={`${h.count} posts on ${new Date(h.date).toLocaleDateString()}`}
                                    />
                                  );
                                })}
                                <span className="text-[9px] text-gray-300 ml-1">trend</span>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {/* Recent Search History */}
                  {(() => {
                    const history: { topic: string; date: string; count: number }[] = typeof window !== 'undefined' ? JSON.parse(localStorage.getItem('boss_intel_history') || '[]') : [];
                    if (history.length === 0) return null;
                    return (
                      <div className="mt-6">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">Recent Search History</div>
                        <div className="space-y-1">
                          {history.slice(0, 15).map((h, i) => (
                            <button
                              key={i}
                              onClick={() => { setQuery(h.topic); search(h.topic); }}
                              className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50 text-left transition-colors"
                            >
                              <span className="text-xs font-medium text-gray-600">{h.topic}</span>
                              <span className="text-[10px] text-gray-300">{h.count} posts · {getTimeAgo(h.date)}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>

            {/* ── Sidebar Stats ─────────────────────────── */}
            <div className="hidden lg:block w-56 shrink-0 space-y-3">
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">Stats</div>
                <div className="space-y-3">
                  <div>
                    <div className="text-[10px] text-gray-400">Total Posts</div>
                    <div className="text-lg font-bold text-[#0F8A8A]">{posts.length}</div>
                  </div>
                  <div className="w-full h-px bg-gray-100" />
                  <div>
                    <div className="text-[10px] text-gray-400">Top Author</div>
                    <div className="text-xs font-semibold truncate">{topAuthor}</div>
                  </div>
                  <div className="w-full h-px bg-gray-100" />
                  <div>
                    <div className="text-[10px] text-gray-400">Post Types</div>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {['post', 'article', 'pulse', 'company'].map((t) => {
                        const count = posts.filter((p) => p.type === t).length;
                        if (count === 0) return null;
                        return (
                          <span key={t} className="text-[9px] px-1.5 py-0.5 rounded-full bg-gray-100 text-gray-500">
                            {t}: {count}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  {dominantSentiment && (
                    <>
                      <div className="w-full h-px bg-gray-100" />
                      <div>
                        <div className="text-[10px] text-gray-400">Dominant Sentiment</div>
                        <div className="text-xs font-semibold capitalize" style={{ color: sentimentColor(dominantSentiment) }}>
                          {dominantSentiment}
                        </div>
                      </div>
                    </>
                  )}
                  <div className="w-full h-px bg-gray-100" />
                  <div>
                    <div className="text-[10px] text-gray-400">Bookmarked</div>
                    <div className="text-xs font-semibold">{bookmarkedIds.size} posts</div>
                  </div>
                </div>
              </div>

              {/* Topic info */}
              {searchedTopic && (
                <div className="bg-white border border-gray-200 rounded-xl p-4">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">Topic</div>
                  <div className="text-sm font-bold text-[#0F8A8A]">{searchedTopic}</div>
                  <div className="text-[10px] text-gray-400 mt-1">
                    Searched {new Date().toLocaleDateString()}
                  </div>
                </div>
              )}

              {/* ── Related Topics (AI) ──────────────── */}
              {searchedTopic && (suggestions.length > 0 || suggestionsLoading) && (
                <div className="bg-white border border-gray-200 rounded-xl p-4" style={{ animation: 'fadeUp 0.4s var(--ease-out)' }}>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">Related Topics</div>
                  {suggestionsLoading ? (
                    <div className="space-y-2">
                      {Array.from({ length: 4 }).map((_, i) => (
                        <Skeleton key={i} className="h-8 w-full" />
                      ))}
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {suggestions.slice(0, 8).map((s, i) => {
                        const sty = SUGGESTION_TYPE_STYLES[s.type] || SUGGESTION_TYPE_STYLES.related;
                        return (
                          <button
                            key={i}
                            onClick={() => { setQuery(s.topic); search(s.topic); }}
                            className="w-full text-left flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-50 transition-colors group"
                          >
                            <span
                              className="text-[8px] font-bold uppercase px-1 py-0.5 rounded mt-0.5 shrink-0"
                              style={{ color: sty.color, backgroundColor: sty.color + '15' }}
                            >
                              {sty.icon}
                            </span>
                            <div className="min-w-0">
                              <div className="text-[11px] font-semibold text-gray-700 group-hover:text-[#0F8A8A] truncate">{s.topic}</div>
                              <div className="text-[9px] text-gray-400 line-clamp-1">{s.reason}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {/* ── Trending in this Space ────────────── */}
              {searchedTopic && trendingTopics.length > 0 && (
                <div className="bg-white border border-gray-200 rounded-xl p-4" style={{ animation: 'fadeUp 0.4s var(--ease-out) 0.1s both' }}>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-2">Trending Now</div>
                  <div className="space-y-1.5">
                    {trendingTopics.slice(0, 5).map((t, i) => {
                      const color = CATEGORY_COLORS[t.category] || '#6B7280';
                      return (
                        <button
                          key={t.topic}
                          onClick={() => { setQuery(t.topic); search(t.topic); }}
                          className="w-full text-left flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-gray-50 transition-colors group"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="text-[11px] font-semibold text-gray-700 group-hover:text-[#0F8A8A] truncate">{t.topic}</div>
                            <div className="h-1 w-full bg-gray-100 rounded-full overflow-hidden mt-1">
                              <div
                                className="h-full rounded-full transition-all duration-700"
                                style={{ width: `${t.score}%`, backgroundColor: color }}
                              />
                            </div>
                          </div>
                          <span
                            className="text-[8px] font-bold px-1.5 py-0.5 rounded shrink-0"
                            style={{ color, backgroundColor: color + '15' }}
                          >
                            {t.score}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Upgrade nudge */}
              {showUpgradeNudge && (
                <div className="bg-gradient-to-br from-[#0F8A8A]/10 to-[#6B5CE7]/10 border border-[#5DCAA5]/20 rounded-xl p-4">
                  <div className="text-xs font-bold mb-1">Unlock full power</div>
                  <div className="text-[10px] text-gray-500 mb-2 leading-relaxed">
                    Unlimited searches, advanced analytics, team collaboration, and API access.
                  </div>
                  <a
                    href="https://cintrico.com"
                    target="_blank"
                    rel="noopener"
                    className="block text-center text-[10px] font-semibold bg-[#0F8A8A] text-white px-3 py-1.5 rounded-md hover:bg-[#0a7070] transition-colors"
                  >
                    Upgrade to Cintrico
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Discovery Dashboard (empty state) ────────── */}
        {!hasResults && !loading && (
          <div className="space-y-6" style={{ animation: 'fadeUp 0.4s var(--ease-out) 0.1s both' }}>

            {/* ── Trending Now ──────────────────────────── */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-gradient-to-br from-[#0F8A8A] to-[#5DCAA5] flex items-center justify-center text-white text-[10px]">T</span>
                    Trending Now
                  </h2>
                  <p className="text-[11px] text-gray-400 mt-0.5">What the business world is talking about on LinkedIn</p>
                </div>
                <Button
                  color="secondary"
                  size="xs"
                  iconLeading={RefreshCcw01}
                  isLoading={trendingLoading}
                  isDisabled={trendingLoading}
                  onClick={() => fetchTrending(activeCategory || undefined, true)}
                >
                  Refresh
                </Button>
              </div>

              {trendingLoading && trendingTopics.length === 0 ? (
                <TrendingSkeleton />
              ) : trendingTopics.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3">
                  {trendingTopics.map((t, i) => (
                    <TrendingCard
                      key={t.topic}
                      {...t}
                      index={i}
                      onClick={() => { setQuery(t.topic); search(t.topic); }}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-300 text-xs">
                  Could not load trending topics. Click Refresh to try again.
                </div>
              )}
            </div>

            {/* ── Industry Pulse ─────────────────────────── */}
            <div>
              <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2 mb-3">
                <span className="w-5 h-5 rounded-md bg-gradient-to-br from-[#2563EB] to-[#6B5CE7] flex items-center justify-center text-white text-[10px]">P</span>
                Industry Pulse
              </h2>
              <div className="flex flex-wrap gap-1.5 mb-4">
                <button
                  onClick={() => { setActiveCategory(''); fetchTrending(undefined); }}
                  className={`text-[11px] px-3 py-1.5 rounded-full font-semibold transition-colors ${
                    !activeCategory
                      ? 'bg-gray-800 text-white'
                      : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                  }`}
                >
                  All
                </button>
                {trendingCategories.map((cat) => {
                  const color = CATEGORY_COLORS[cat] || '#6B7280';
                  const isActive = activeCategory === cat;
                  return (
                    <button
                      key={cat}
                      onClick={() => { setActiveCategory(cat); fetchTrending(cat); }}
                      className="text-[11px] px-3 py-1.5 rounded-full font-semibold transition-colors"
                      style={{
                        backgroundColor: isActive ? color : color + '10',
                        color: isActive ? '#fff' : color,
                      }}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              {/* Quick-search buttons for filtered topics */}
              {activeCategory && trendingTopics.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
                  {trendingTopics.slice(0, 3).map((t, i) => {
                    const color = CATEGORY_COLORS[t.category] || '#6B7280';
                    return (
                      <button
                        key={t.topic}
                        onClick={() => { setQuery(t.topic); search(t.topic); }}
                        className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-3 hover:border-gray-300 hover:shadow-sm transition-all text-left"
                        style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.06}s both` }}
                      >
                        <div
                          className="w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold shrink-0"
                          style={{ backgroundColor: color }}
                        >
                          {i + 1}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-gray-800 truncate">{t.topic}</div>
                          <div className="text-[10px] text-gray-400">{t.postCount} posts this week</div>
                        </div>
                        <span className="text-gray-300 text-xs shrink-0">→</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* ── Your Topics (saved searches) ───────────── */}
            {savedSearches.length > 0 && (
              <div style={{ animation: 'fadeUp 0.4s var(--ease-out) 0.15s both' }}>
                <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2 mb-3">
                  <span className="w-5 h-5 rounded-md bg-gradient-to-br from-[#D85A30] to-[#eab308] flex items-center justify-center text-white text-[10px]">Y</span>
                  Your Topics
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {savedSearches.slice(0, 6).map((s, i) => {
                    const ago = getTimeAgo(s.lastSearched);
                    return (
                      <button
                        key={s.topic}
                        onClick={() => { setQuery(s.topic); search(s.topic); }}
                        className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl p-3 hover:border-[#D85A30]/30 hover:shadow-sm transition-all text-left group"
                        style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.04}s both` }}
                      >
                        <div className="w-8 h-8 rounded-lg bg-[#D85A30]/10 flex items-center justify-center text-[#D85A30] text-sm shrink-0">
                          {s.resultCount}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-gray-800 truncate group-hover:text-[#D85A30]">{s.topic}</div>
                          <div className="text-[10px] text-gray-400">Last checked {ago}</div>
                        </div>
                        <span className="text-[10px] text-gray-300 group-hover:text-[#D85A30] shrink-0">Search →</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ── Capabilities overview ──────────────────── */}
            <div className="flex justify-center gap-4 text-gray-300 pt-2" style={{ animation: 'fadeUp 0.5s var(--ease-out) 0.25s both' }}>
              {[
                { icon: '📋', label: 'Content Feed' },
                { icon: '🧠', label: 'AI Analysis' },
                { icon: '🏆', label: 'Competitive' },
                { icon: '👤', label: 'Lead Discovery' },
              ].map((item) => (
                <div key={item.label} className="flex flex-col items-center gap-1 text-[11px]">
                  <span className="text-lg">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Coming Soon — Other Platforms */}
        <div className="flex justify-center gap-3 mt-6 mb-4">
          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl opacity-60">
            <span>👥</span>
            <span className="text-xs font-semibold text-gray-400">Facebook Intel</span>
            <span className="text-[9px] px-1.5 py-0.5 bg-gray-100 text-gray-400 rounded-full font-semibold">Coming Soon</span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-xl opacity-60">
            <span>𝕏</span>
            <span className="text-xs font-semibold text-gray-400">X/Twitter Intel</span>
            <span className="text-[9px] px-1.5 py-0.5 bg-gray-100 text-gray-400 rounded-full font-semibold">Coming Soon</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Time ago helper ─────────────────────────────────────
function getTimeAgo(isoString: string): string {
  const now = Date.now();
  const then = new Date(isoString).getTime();
  const diff = now - then;

  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;

  const weeks = Math.floor(days / 7);
  if (weeks < 4) return `${weeks}w ago`;

  return new Date(isoString).toLocaleDateString();
}
