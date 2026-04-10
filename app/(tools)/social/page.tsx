'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import { PLATFORMS, type Platform } from '@/lib/social/platforms';
import { Button, Input } from '@/components/ui';
import { Badge, BadgeWithDot } from '@/components/ui';
import {
  Send01,
  Calendar,
  Zap,
  Download01,
  SearchMd,
  Upload01,
  Image01,
  PlayCircle,
  XClose,
  AlertTriangle,
} from '@untitledui/icons';
import type { StockAsset, AspectRatio } from '@/lib/media/types';
const Zap01 = Zap;

// ── Types ──────────────────────────────────────────────────────
interface ScheduledPost {
  id: string;
  content: string;
  platforms: string[];
  mediaUrl?: string;
  scheduledFor: string;
  status: 'scheduled' | 'posted' | 'failed' | 'cancelled';
  createdAt: string;
}

interface PostedPost extends ScheduledPost {
  postedAt: string;
  metrics: {
    likes: number;
    comments: number;
    shares: number;
    views: number;
  };
  liveUrl?: string;
}

interface ConnectedPlatform {
  id: string;
  connected: boolean;
  handle?: string;
  needsReauth?: boolean;
}

// ── localStorage helpers ───────────────────────────────────────
const LS_SCHEDULED = 'boss_social_scheduled';
const LS_POSTED = 'boss_social_posted';
const LS_CONNECTIONS = 'boss_social_connections';

function lsGet<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; }
}
function lsSet(key: string, val: unknown) {
  if (typeof window === 'undefined') return;
  localStorage.setItem(key, JSON.stringify(val));
}

// ── Mock data for demo ─────────────────────────────────────────
const MOCK_POSTED: PostedPost[] = [
  {
    id: 'demo_1', content: 'Just shipped BOSS Social — schedule posts to LinkedIn, X, Instagram, TikTok, and more from one place. The future of social media management is here. #BuildInPublic #SaaS',
    platforms: ['linkedin', 'x'], mediaUrl: undefined,
    scheduledFor: '2026-04-05T09:00:00Z', status: 'posted',
    createdAt: '2026-04-04T18:00:00Z', postedAt: '2026-04-05T09:00:00Z',
    metrics: { likes: 284, comments: 47, shares: 31, views: 4200 },
  },
  {
    id: 'demo_2', content: 'The biggest mistake founders make on LinkedIn: posting features instead of stories. People buy transformation, not tools. Share the before/after, not the changelog.',
    platforms: ['linkedin'], mediaUrl: undefined,
    scheduledFor: '2026-04-06T08:00:00Z', status: 'posted',
    createdAt: '2026-04-05T20:00:00Z', postedAt: '2026-04-06T08:00:00Z',
    metrics: { likes: 531, comments: 89, shares: 62, views: 7800 },
  },
  {
    id: 'demo_3', content: 'AI can write your captions, but it can\'t replace your perspective. Use AI to amplify your voice, not replace it. #ContentCreation #AITools',
    platforms: ['instagram', 'tiktok'], mediaUrl: undefined,
    scheduledFor: '2026-04-07T12:00:00Z', status: 'posted',
    createdAt: '2026-04-06T10:00:00Z', postedAt: '2026-04-07T12:00:00Z',
    metrics: { likes: 1203, comments: 156, shares: 88, views: 18400 },
  },
];

const ANALYTICS_DATA = {
  postsPerPlatform: [
    { platform: 'linkedin', count: 12, color: '#0A66C2' },
    { platform: 'x', count: 28, color: '#000000' },
    { platform: 'instagram', count: 8, color: '#E4405F' },
    { platform: 'tiktok', count: 5, color: '#6B5CE7' },
    { platform: 'facebook', count: 6, color: '#1877F2' },
    { platform: 'youtube', count: 3, color: '#FF0000' },
  ],
  heatmap: [
    [0, 0, 0, 0, 0, 0, 0],
    [0, 1, 2, 1, 1, 0, 0],
    [0, 3, 5, 4, 4, 2, 0],
    [0, 4, 6, 5, 5, 3, 0],
    [0, 3, 5, 4, 4, 2, 0],
    [0, 1, 2, 2, 1, 1, 0],
    [0, 0, 0, 0, 0, 0, 0],
  ],
};

const TAB_LABELS = [
  { key: 'compose', label: 'Compose', icon: '✍️' },
  { key: 'scheduled', label: 'Scheduled', icon: '🕐' },
  { key: 'history', label: 'History', icon: '📋' },
  { key: 'analytics', label: 'Analytics', icon: '📊' },
  { key: 'connect', label: 'Connect', icon: '🔌' },
];

const HEATMAP_HOURS = ['6am', '9am', '12pm', '3pm', '6pm', '9pm', '12am'];
const HEATMAP_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// ── Platform Preview ───────────────────────────────────────────
function PlatformPreview({ platform, content }: { platform: Platform; content: string }) {
  const truncated = content.length > platform.maxLength
    ? content.slice(0, platform.maxLength - 3) + '...'
    : content;

  const previewStyles: Record<string, { bg: string; border: string; text: string; meta: string }> = {
    linkedin: { bg: 'bg-white', border: 'border-gray-200', text: 'text-gray-800', meta: 'text-gray-500' },
    x: { bg: 'bg-black', border: 'border-gray-800', text: 'text-white', meta: 'text-gray-400' },
    facebook: { bg: 'bg-[#F0F2F5]', border: 'border-[#CED0D4]', text: 'text-gray-800', meta: 'text-gray-500' },
    instagram: { bg: 'bg-white', border: 'border-gray-200', text: 'text-gray-800', meta: 'text-gray-400' },
    tiktok: { bg: 'bg-black', border: 'border-gray-800', text: 'text-white', meta: 'text-gray-400' },
    youtube: { bg: 'bg-[#0F0F0F]', border: 'border-gray-800', text: 'text-white', meta: 'text-gray-400' },
  };

  const s = previewStyles[platform.id] || previewStyles.linkedin;
  const pct = Math.min(100, (content.length / platform.maxLength) * 100);
  const over = content.length > platform.maxLength;

  return (
    <div className={`rounded-xl border ${s.bg} ${s.border} p-3 text-xs`}>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-base">{platform.icon}</span>
        <span className={`font-semibold ${s.text}`}>{platform.name}</span>
        <span className={`ml-auto font-mono text-[10px] ${over ? 'text-red-400' : s.meta}`}>
          {content.length}/{platform.maxLength}
        </span>
      </div>
      {content ? (
        <p className={`leading-relaxed whitespace-pre-wrap ${s.text} ${over ? 'opacity-60' : ''}`}>
          {truncated || <span className="opacity-40">Your post preview...</span>}
        </p>
      ) : (
        <p className={`${s.meta} italic`}>Start typing to preview...</p>
      )}
      {/* Character bar */}
      <div className="mt-2 h-0.5 rounded-full bg-gray-700/20 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${over ? 'bg-red-500' : 'bg-[#5DCAA5]'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

// ── Smart aspect-ratio default from selected platforms ────────
type StockAspectFilter = 'any' | '16:9' | '9:16' | '1:1' | '4:5';

function getDefaultAspect(selectedPlatforms: string[]): StockAspectFilter {
  if (selectedPlatforms.length === 0) return 'any';
  const allPortrait = selectedPlatforms.every((p) =>
    ['tiktok', 'instagram-reels', 'youtube-shorts'].includes(p)
  );
  if (allPortrait) return '9:16';
  const allSquare = selectedPlatforms.every((p) => p === 'instagram');
  if (allSquare) return '1:1';
  const allLandscape = selectedPlatforms.every((p) =>
    ['linkedin', 'x', 'facebook', 'youtube'].includes(p)
  );
  if (allLandscape) return '16:9';
  return 'any';
}

const STOCK_SUGGESTED_CHIPS = ['dark tech', 'nature', 'office', 'urban'];
const STOCK_MOOD_CHIPS = [
  'any',
  'dark',
  'bright',
  'tech',
  'nature',
  'lifestyle',
  'corporate',
  'minimal',
];

// ── Main Component ─────────────────────────────────────────────
export default function SocialPage() {
  const [tab, setTab] = useState<string>('compose');

  // Compose state
  const [content, setContent] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>(['linkedin', 'x']);
  const [mediaUrl, setMediaUrl] = useState('');
  const [scheduleMode, setScheduleMode] = useState<'now' | 'later'>('now');
  const [scheduleAt, setScheduleAt] = useState('');
  const [posting, setPosting] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: 'ok' | 'err' } | null>(null);
  const [optimizing, setOptimizing] = useState<string | null>(null);
  const [optimizeTarget, setOptimizeTarget] = useState<string>('linkedin');
  const [hashtagSuggestions, setHashtagSuggestions] = useState<string[]>([]);

  // ── Stock media picker state ─────────────────────────────────
  const [mediaSource, setMediaSource] = useState<'upload' | 'generate' | 'stock'>('upload');
  const [stockQuery, setStockQuery] = useState('');
  const [stockResults, setStockResults] = useState<StockAsset[]>([]);
  const [stockLoading, setStockLoading] = useState(false);
  const [stockTypes, setStockTypes] = useState<'all' | 'video' | 'photo'>('all');
  const [stockAspect, setStockAspect] = useState<StockAspectFilter>('any');
  const [stockAspectManual, setStockAspectManual] = useState(false);
  const [stockMood, setStockMood] = useState<string>('any');
  const [stockErrors, setStockErrors] = useState<Array<{ source: string; message: string }>>([]);
  const [stockAttaching, setStockAttaching] = useState<string | null>(null);
  const [stockAttribution, setStockAttribution] = useState<StockAsset['attribution'] | null>(null);
  const [addAttribution, setAddAttribution] = useState(true);

  // Data
  const [scheduled, setScheduled] = useState<ScheduledPost[]>([]);
  const [posted] = useState<PostedPost[]>(MOCK_POSTED);
  const [connections, setConnections] = useState<ConnectedPlatform[]>([]);

  // Filters
  const [historyFilter, setHistoryFilter] = useState<string>('all');
  const [scheduleFilter, setScheduleFilter] = useState<string>('all');

  // Drag-drop
  const dropRef = useRef<HTMLDivElement>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    setScheduled(lsGet<ScheduledPost[]>(LS_SCHEDULED, []));
    setConnections(
      lsGet<ConnectedPlatform[]>(
        LS_CONNECTIONS,
        PLATFORMS.map((p) => ({ id: p.id, connected: p.id === 'linkedin' || p.id === 'x' }))
      )
    );
  }, []);

  const showToast = useCallback((msg: string, type: 'ok' | 'err' = 'ok') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  }, []);

  // ── Toggle platform ─────────────────────────────────────────
  const togglePlatform = (id: string) => {
    setSelectedPlatforms((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  // ── Smart aspect-ratio default based on selected platforms ───
  useEffect(() => {
    if (stockAspectManual) return;
    const next = getDefaultAspect(selectedPlatforms);
    setStockAspect((prev) => (prev === next ? prev : next));
  }, [selectedPlatforms, stockAspectManual]);

  // ── Debounced stock search ───────────────────────────────────
  const runStockSearch = useCallback(async (q: string) => {
    if (!q.trim()) {
      setStockResults([]);
      setStockErrors([]);
      return;
    }
    setStockLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('q', q);
      params.set('limit', '40');
      if (stockTypes === 'video') params.set('types', 'video');
      else if (stockTypes === 'photo') params.set('types', 'photo');
      else params.set('types', 'video,photo');
      if (stockAspect !== 'any') params.set('aspect', stockAspect);
      if (stockMood !== 'any') params.set('mood', stockMood);
      const res = await fetch(`/api/media/stock/search?${params.toString()}`);
      if (!res.ok) throw new Error(`Search failed (${res.status})`);
      const data = await res.json();
      setStockResults(Array.isArray(data.assets) ? data.assets : []);
      setStockErrors(Array.isArray(data.errors) ? data.errors : []);
    } catch (err) {
      setStockResults([]);
      setStockErrors([{ source: 'client', message: (err as Error).message }]);
    } finally {
      setStockLoading(false);
    }
  }, [stockTypes, stockAspect, stockMood]);

  // Debounce query-driven search (350ms)
  useEffect(() => {
    if (mediaSource !== 'stock') return;
    if (!stockQuery.trim()) {
      setStockResults([]);
      setStockErrors([]);
      return;
    }
    const t = setTimeout(() => runStockSearch(stockQuery), 350);
    return () => clearTimeout(t);
  }, [stockQuery, mediaSource, runStockSearch]);

  // Auto re-run when filters change if we already have a query
  useEffect(() => {
    if (mediaSource !== 'stock') return;
    if (!stockQuery.trim()) return;
    runStockSearch(stockQuery);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stockTypes, stockAspect, stockMood]);

  // ── Attach stock asset to post ──────────────────────────────
  const attachStockToPost = async (asset: StockAsset) => {
    setStockAttaching(asset.id);
    try {
      const res = await fetch('/api/media/stock/cache', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ asset }),
      });
      const cached = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(cached?.error || `Cache failed (${res.status})`);
      const url: string = cached.r2Url || asset.downloadUrl;

      // Existing compose flow uses a single mediaUrl slot — match that shape
      setMediaUrl(url);

      // Attribution: if required, auto-append line and surface checkbox UI
      if (asset.attribution?.required) {
        setStockAttribution(asset.attribution);
        setAddAttribution(true);
        if (asset.attribution.name) {
          const line = `\n\nImage by ${asset.attribution.name}${
            asset.attribution.url ? ` (${asset.attribution.url})` : ''
          }`;
          setContent((c) => (c.includes(line) ? c : c + line));
        }
      } else {
        setStockAttribution(null);
      }

      showToast('Stock media attached!');
    } catch (err) {
      showToast('Failed to attach: ' + (err as Error).message, 'err');
    } finally {
      setStockAttaching(null);
    }
  };

  // ── Toggle attribution line in post content ─────────────────
  const toggleAttributionLine = (checked: boolean) => {
    if (!stockAttribution?.name) {
      setAddAttribution(checked);
      return;
    }
    const line = `\n\nImage by ${stockAttribution.name}${
      stockAttribution.url ? ` (${stockAttribution.url})` : ''
    }`;
    if (checked) {
      setContent((c) => (c.includes(line) ? c : c + line));
    } else {
      setContent((c) => c.replace(line, ''));
    }
    setAddAttribution(checked);
  };

  // ── Post / Schedule ─────────────────────────────────────────
  const handlePost = async () => {
    if (!content.trim()) { showToast('Please write some content first.', 'err'); return; }
    if (selectedPlatforms.length === 0) { showToast('Select at least one platform.', 'err'); return; }
    if (scheduleMode === 'later' && !scheduleAt) { showToast('Pick a date/time to schedule.', 'err'); return; }

    setPosting(true);
    try {
      const endpoint = scheduleMode === 'later' ? '/api/social/schedule' : '/api/social/post';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, platforms: selectedPlatforms, mediaUrl: mediaUrl || undefined, scheduleAt: scheduleMode === 'later' ? scheduleAt : undefined }),
      });
      const data = await res.json();

      if (!res.ok) throw new Error(data.error || 'Failed');

      if (scheduleMode === 'later') {
        const newPost: ScheduledPost = {
          id: data.postId,
          content,
          platforms: selectedPlatforms,
          mediaUrl: mediaUrl || undefined,
          scheduledFor: scheduleAt,
          status: 'scheduled',
          createdAt: new Date().toISOString(),
        };
        const updated = [newPost, ...scheduled];
        setScheduled(updated);
        lsSet(LS_SCHEDULED, updated);
        showToast(`Scheduled for ${new Date(scheduleAt).toLocaleString()}`);
      } else {
        showToast('Post queued! Configure Composio to publish live.');
      }

      setContent('');
      setMediaUrl('');
      setHashtagSuggestions([]);
    } catch (err: any) {
      showToast(err.message, 'err');
    } finally {
      setPosting(false);
    }
  };

  // ── AI Optimize ─────────────────────────────────────────────
  const handleOptimize = async (platform: string) => {
    if (!content.trim()) { showToast('Write some content first.', 'err'); return; }
    setOptimizing(platform);
    try {
      const res = await fetch('/api/social/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, platform }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Optimization failed');
      setContent(data.optimizedContent);
      setHashtagSuggestions(data.hashtags || []);
      showToast(`Optimized for ${platform}! ${data.tips?.[0] || ''}`);
    } catch (err: any) {
      showToast(err.message, 'err');
    } finally {
      setOptimizing(null);
    }
  };

  // ── Cancel scheduled ────────────────────────────────────────
  const cancelScheduled = (id: string) => {
    const updated = scheduled.map((p) => p.id === id ? { ...p, status: 'cancelled' as const } : p);
    setScheduled(updated);
    lsSet(LS_SCHEDULED, updated);
    showToast('Post cancelled.');
  };

  // ── Connect / Disconnect platform ───────────────────────────
  const toggleConnection = (id: string) => {
    const updated = connections.map((c) =>
      c.id === id ? { ...c, connected: !c.connected, needsReauth: false } : c
    );
    setConnections(updated);
    lsSet(LS_CONNECTIONS, updated);
    const p = PLATFORMS.find((p) => p.id === id);
    const conn = connections.find((c) => c.id === id);
    showToast(conn?.connected ? `${p?.name} disconnected.` : `${p?.name} connection stub — add Composio API key to enable real OAuth.`);
  };

  // ── Drag-drop media ─────────────────────────────────────────
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const url = e.dataTransfer.getData('text/plain');
    if (url) { setMediaUrl(url); return; }
    const file = e.dataTransfer.files?.[0];
    if (file) { setMediaUrl(URL.createObjectURL(file)); }
  };

  // ── Connection status indicator ──────────────────────────────
  const getConnectionStatus = (id: string) => {
    return connections.find((c) => c.id === id);
  };

  const connectedCount = connections.filter((c) => c.connected).length;

  // ── Analytics max ───────────────────────────────────────────
  const maxCount = Math.max(...ANALYTICS_DATA.postsPerPlatform.map((d) => d.count));

  // ── Filtered history ─────────────────────────────────────────
  const filteredHistory = historyFilter === 'all'
    ? posted
    : posted.filter((p) => p.platforms.includes(historyFilter));

  const filteredScheduled = scheduleFilter === 'all'
    ? scheduled
    : scheduled.filter((p) => p.platforms.includes(scheduleFilter));

  return (
    <div className="min-h-full bg-gray-50" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
      {/* Toast */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-2.5 rounded-xl text-sm font-semibold shadow-lg border ${
            toast.type === 'ok'
              ? 'bg-[#5DCAA5] text-white border-[#5DCAA5]'
              : 'bg-red-500 text-white border-red-500'
          }`}
          style={{ animation: 'slideDown 0.25s var(--ease-out)' }}
        >
          {toast.msg}
        </div>
      )}

      {/* ── Page Header ─────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 px-4 md:px-8 py-5">
        <div className="max-w-screen-2xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-2xl">📢</span>
                <h1 className="text-xl font-bold tracking-tight">BOSS Social</h1>
                <Badge color="teal" size="sm">BETA</Badge>
              </div>
              <p className="text-sm text-gray-500">Post to LinkedIn, X, Facebook, Instagram, TikTok from one place</p>
            </div>

            {/* Connected platforms indicator */}
            <div className="flex items-center gap-2 flex-wrap">
              {PLATFORMS.map((p) => {
                const conn = getConnectionStatus(p.id);
                return (
                  <div key={p.id} title={`${p.name}: ${conn?.connected ? 'Connected' : 'Not connected'}`}
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-semibold border transition-all ${
                      conn?.connected
                        ? 'bg-[#5DCAA5]/10 border-[#5DCAA5]/30 text-[#0F8A8A]'
                        : conn?.needsReauth
                        ? 'bg-amber-50 border-amber-200 text-amber-600'
                        : 'bg-gray-50 border-gray-200 text-gray-400'
                    }`}>
                    <span>{p.icon}</span>
                    <span className="hidden sm:inline">{p.name.split(' ')[0]}</span>
                    <span className="text-[10px]">
                      {conn?.connected ? '✓' : conn?.needsReauth ? '⚠' : '○'}
                    </span>
                  </div>
                );
              })}
              <span className="text-xs text-gray-400">{connectedCount}/{PLATFORMS.length}</span>
            </div>
          </div>
        </div>
      </div>

      {/* ── Tabs ────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-200 px-4 md:px-8">
        <div className="max-w-screen-2xl mx-auto flex gap-0.5 overflow-x-auto">
          {TAB_LABELS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-3 text-sm font-semibold border-b-2 transition-all whitespace-nowrap ${
                tab === t.key
                  ? 'border-[#5DCAA5] text-[#0F8A8A]'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <span>{t.icon}</span>
              {t.label}
              {t.key === 'scheduled' && scheduled.filter((s) => s.status === 'scheduled').length > 0 && (
                <Badge color="purple" size="sm">
                  {scheduled.filter((s) => s.status === 'scheduled').length}
                </Badge>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-screen-2xl mx-auto px-4 md:px-8 py-6">

        {/* ══════════════════════════════════════════════════
            COMPOSE TAB
        ══════════════════════════════════════════════════ */}
        {tab === 'compose' && (
          <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
            {/* Left — Editor */}
            <div className="lg:col-span-3 flex flex-col gap-4">

              {/* Platform selector */}
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Select Platforms</div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {PLATFORMS.map((p) => {
                    const conn = getConnectionStatus(p.id);
                    const active = selectedPlatforms.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        onClick={() => togglePlatform(p.id)}
                        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm font-semibold transition-all ${
                          active
                            ? 'border-[#5DCAA5] bg-[#5DCAA5]/8 text-[#0F8A8A]'
                            : 'border-gray-200 text-gray-500 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                      >
                        <span>{p.icon}</span>
                        <span className="truncate text-xs">{p.name.split(' ')[0]}</span>
                        {active && <span className="ml-auto text-[10px] text-[#5DCAA5]">✓</span>}
                        {!conn?.connected && (
                          <span className="ml-auto text-[10px] text-gray-300" title="Not connected">○</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Content editor */}
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="flex items-center justify-between mb-2">
                  <div className="text-xs font-bold uppercase tracking-wider text-gray-400">Content</div>
                  <div className="flex items-center gap-2">
                    {selectedPlatforms.length > 0 && (
                      <div className="flex items-center gap-1">
                        <span className="text-[11px] text-gray-400">Optimize for:</span>
                        <select
                          value={optimizeTarget}
                          onChange={(e) => setOptimizeTarget(e.target.value)}
                          className="text-[11px] border border-gray-200 rounded-md px-1.5 py-0.5 focus:outline-none focus:border-[#5DCAA5]"
                        >
                          {selectedPlatforms.map((id) => {
                            const p = PLATFORMS.find((p) => p.id === id);
                            return <option key={id} value={id}>{p?.name}</option>;
                          })}
                        </select>
                        <button
                          onClick={() => handleOptimize(optimizeTarget)}
                          disabled={!!optimizing || !content.trim()}
                          className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-[#6B5CE7]/10 text-[#6B5CE7] hover:bg-[#6B5CE7]/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          {optimizing === optimizeTarget ? '...' : '✨ AI'}
                        </button>
                      </div>
                    )}
                  </div>
                </div>
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="What's on your mind? Write your post here and it will be adapted for each platform..."
                  rows={8}
                  className="w-full resize-none text-sm text-gray-800 placeholder-gray-300 border-0 outline-none leading-relaxed"
                />

                {/* Hashtag suggestions */}
                {hashtagSuggestions.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-100">
                    <div className="text-[11px] text-gray-400 mb-1.5">Suggested hashtags — click to add:</div>
                    <div className="flex flex-wrap gap-1.5">
                      {hashtagSuggestions.map((tag) => (
                        <button
                          key={tag}
                          onClick={() => setContent((c) => c + (c.endsWith(' ') ? '' : ' ') + tag)}
                          className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#5DCAA5]/10 text-[#0F8A8A] hover:bg-[#5DCAA5]/20 transition-all"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Character counts */}
                {content && selectedPlatforms.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-gray-100 flex flex-wrap gap-2">
                    {selectedPlatforms.map((id) => {
                      const p = PLATFORMS.find((pl) => pl.id === id)!;
                      if (!p) return null;
                      const over = content.length > p.maxLength;
                      return (
                        <span key={id} className={`text-[11px] font-mono px-1.5 py-0.5 rounded ${over ? 'bg-red-50 text-red-500' : 'bg-gray-50 text-gray-400'}`}>
                          {p.icon} {content.length}/{p.maxLength}
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Media section (Upload / Generate / Stock) */}
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                {/* 3-way source toggle */}
                <div className="flex items-center gap-1.5 p-1 rounded-lg bg-gray-50 border border-gray-100 mb-3">
                  <button
                    onClick={() => setMediaSource('upload')}
                    className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md transition-all ${
                      mediaSource === 'upload'
                        ? 'bg-white text-[#0F8A8A] shadow-sm border border-gray-200'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <Upload01 className="size-3.5" />
                    Upload
                  </button>
                  <button
                    disabled
                    title="Coming soon"
                    className="flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md text-gray-400 cursor-not-allowed opacity-60 relative"
                  >
                    <Zap01 className="size-3.5" />
                    Generate
                    <span className="ml-1 text-[9px] px-1 py-[1px] rounded-full bg-[#6B5CE7]/10 text-[#6B5CE7] font-bold">
                      Soon
                    </span>
                  </button>
                  <button
                    onClick={() => setMediaSource('stock')}
                    className={`flex-1 flex items-center justify-center gap-1.5 text-xs font-semibold px-2.5 py-1.5 rounded-md transition-all ${
                      mediaSource === 'stock'
                        ? 'bg-white text-[#0F8A8A] shadow-sm border border-gray-200'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <SearchMd className="size-3.5" />
                    Stock Library
                  </button>
                </div>

                {/* Upload panel (default) */}
                {mediaSource === 'upload' && (
                  <div
                    ref={dropRef}
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={onDrop}
                    className={`rounded-lg border-2 border-dashed p-5 text-center transition-all ${
                      dragOver ? 'border-[#5DCAA5] bg-[#5DCAA5]/5' : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-2xl mb-1">🖼️</div>
                    <div className="text-sm font-semibold text-gray-600 mb-1">Drop media here or paste a URL</div>
                    <div className="text-xs text-gray-400 mb-3">Supports images and videos from BOSS Videos</div>
                    <input
                      type="text"
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      placeholder="https://boss-media.cendien.workers.dev/..."
                      className="w-full text-xs px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#5DCAA5] font-mono"
                    />
                    {mediaUrl && (
                      <div className="mt-2 flex items-center gap-2">
                        <span className="text-[11px] text-[#5DCAA5] font-semibold">Media attached</span>
                        <button
                          onClick={() => { setMediaUrl(''); setStockAttribution(null); }}
                          className="text-[11px] text-gray-400 hover:text-red-500 transition-colors"
                        >
                          Remove
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Stock Library panel */}
                {mediaSource === 'stock' && (
                  <div className="flex flex-col gap-3">
                    {/* Search bar */}
                    <Input
                      size="sm"
                      icon={SearchMd}
                      value={stockQuery}
                      onChange={(e) => setStockQuery(e.target.value)}
                      placeholder="Search Unsplash, Pexels, Pixabay, Mixkit..."
                    />

                    {/* Filter row */}
                    <div className="flex flex-wrap items-center gap-2">
                      {/* Type chips */}
                      <div className="flex items-center gap-1 p-0.5 rounded-md bg-gray-50 border border-gray-100">
                        {(['all', 'video', 'photo'] as const).map((t) => (
                          <button
                            key={t}
                            onClick={() => setStockTypes(t)}
                            className={`text-[11px] font-semibold px-2 py-1 rounded capitalize transition-all ${
                              stockTypes === t
                                ? 'bg-white text-[#0F8A8A] shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>

                      {/* Aspect ratio chips */}
                      <div className="flex items-center gap-1 p-0.5 rounded-md bg-gray-50 border border-gray-100">
                        {(['any', '16:9', '9:16', '1:1', '4:5'] as const).map((a) => (
                          <button
                            key={a}
                            onClick={() => {
                              setStockAspect(a);
                              setStockAspectManual(true);
                            }}
                            className={`text-[11px] font-semibold px-2 py-1 rounded transition-all ${
                              stockAspect === a
                                ? 'bg-white text-[#0F8A8A] shadow-sm'
                                : 'text-gray-500 hover:text-gray-700'
                            }`}
                          >
                            {a}
                          </button>
                        ))}
                      </div>

                      {/* Auto-aspect hint */}
                      {!stockAspectManual && selectedPlatforms.length > 0 && stockAspect !== 'any' && (
                        <span className="text-[10px] text-[#0F8A8A] bg-[#5DCAA5]/10 px-1.5 py-0.5 rounded-full font-semibold">
                          auto: {stockAspect}
                        </span>
                      )}
                      {stockAspectManual && (
                        <button
                          onClick={() => {
                            setStockAspectManual(false);
                            setStockAspect(getDefaultAspect(selectedPlatforms));
                          }}
                          className="text-[10px] text-gray-400 hover:text-[#0F8A8A] underline"
                        >
                          Reset to auto
                        </button>
                      )}
                    </div>

                    {/* Mood chips */}
                    <div className="flex flex-wrap items-center gap-1">
                      {STOCK_MOOD_CHIPS.map((m) => (
                        <button
                          key={m}
                          onClick={() => setStockMood(m)}
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize transition-all ${
                            stockMood === m
                              ? 'bg-[#6B5CE7]/10 border-[#6B5CE7]/30 text-[#6B5CE7]'
                              : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>

                    {/* Errors */}
                    {stockErrors.length > 0 && (
                      <div className="text-[11px] text-amber-600 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1.5 flex items-start gap-1.5">
                        <AlertTriangle className="size-3.5 shrink-0 mt-[1px]" />
                        <div>
                          {stockErrors.slice(0, 2).map((e, i) => (
                            <div key={i}>
                              <span className="font-semibold">{e.source}:</span> {e.message}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Results grid */}
                    {stockLoading ? (
                      <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                        {Array.from({ length: 10 }).map((_, i) => (
                          <div
                            key={i}
                            className="aspect-square rounded-lg bg-gray-100 animate-pulse"
                          />
                        ))}
                      </div>
                    ) : stockResults.length > 0 ? (
                      <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                        {stockResults.map((asset) => {
                          const isVideo = asset.type === 'video';
                          const attaching = stockAttaching === asset.id;
                          return (
                            <div
                              key={asset.id}
                              className="group relative rounded-lg overflow-hidden border border-gray-200 bg-gray-50 aspect-square hover-lift"
                            >
                              {isVideo && asset.previewUrl ? (
                                <video
                                  src={asset.previewUrl}
                                  poster={asset.thumbnailUrl}
                                  muted
                                  loop
                                  playsInline
                                  className="w-full h-full object-cover"
                                  onMouseEnter={(e) => e.currentTarget.play().catch(() => {})}
                                  onMouseLeave={(e) => e.currentTarget.pause()}
                                />
                              ) : (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={asset.thumbnailUrl}
                                  alt={asset.title || 'stock asset'}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                              )}

                              {/* Source badge */}
                              <div className="absolute top-1 left-1 text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-black/70 text-white backdrop-blur-sm">
                                {asset.source}
                              </div>

                              {/* Type / duration badge */}
                              {isVideo && (
                                <div className="absolute top-1 right-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-black/70 text-white backdrop-blur-sm flex items-center gap-0.5">
                                  <PlayCircle className="size-2.5" />
                                  {asset.durationSec ? `${Math.round(asset.durationSec)}s` : 'video'}
                                </div>
                              )}

                              {/* Hover overlay with Attach button */}
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center opacity-0 group-hover:opacity-100">
                                <button
                                  onClick={() => attachStockToPost(asset)}
                                  disabled={attaching}
                                  className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#5DCAA5] text-white hover:bg-[#0F8A8A] transition-colors disabled:opacity-60"
                                >
                                  {attaching ? 'Attaching...' : 'Attach'}
                                </button>
                              </div>

                              {/* Attribution strip */}
                              {asset.attribution?.name && (
                                <div className="absolute bottom-0 inset-x-0 px-1.5 py-0.5 bg-gradient-to-t from-black/70 to-transparent text-[9px] text-white/90 truncate">
                                  {asset.attribution.name}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : stockQuery.trim() ? (
                      <div className="text-center py-6 text-xs text-gray-400">
                        No results. Try a different search.
                      </div>
                    ) : (
                      <div className="text-center py-6">
                        <Image01 className="size-6 mx-auto text-gray-300 mb-2" />
                        <div className="text-xs text-gray-500 mb-2">Search across 8 stock libraries</div>
                        <div className="flex flex-wrap justify-center gap-1.5">
                          {STOCK_SUGGESTED_CHIPS.map((c) => (
                            <button
                              key={c}
                              onClick={() => setStockQuery(c)}
                              className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#5DCAA5]/10 text-[#0F8A8A] hover:bg-[#5DCAA5]/20 transition-all"
                            >
                              {c}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Attached stock media indicator */}
                    {mediaUrl && (
                      <div className="flex items-center gap-2 pt-2 border-t border-gray-100">
                        <span className="text-[11px] text-[#5DCAA5] font-semibold">Media attached</span>
                        <span className="text-[11px] text-gray-400 font-mono truncate max-w-[200px]">
                          {mediaUrl}
                        </span>
                        <button
                          onClick={() => {
                            setMediaUrl('');
                            setStockAttribution(null);
                          }}
                          className="ml-auto text-[11px] text-gray-400 hover:text-red-500 transition-colors flex items-center gap-0.5"
                        >
                          <XClose className="size-3" />
                          Remove
                        </button>
                      </div>
                    )}

                    {/* Attribution checkbox (when required) */}
                    {stockAttribution?.required && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-2 flex items-start gap-2">
                        <input
                          type="checkbox"
                          id="stock-attribution"
                          checked={addAttribution}
                          onChange={(e) => toggleAttributionLine(e.target.checked)}
                          className="mt-0.5 accent-[#0F8A8A]"
                        />
                        <label htmlFor="stock-attribution" className="text-[11px] text-amber-800 leading-relaxed">
                          <span className="font-bold">Add attribution</span> — required by{' '}
                          {stockAttribution.licenseName || 'license'}.
                          {!addAttribution && (
                            <span className="block mt-0.5 text-red-600 font-semibold">
                              Warning: attribution is required — unchecking may violate the license.
                            </span>
                          )}
                        </label>
                      </div>
                    )}
                  </div>
                )}

                {/* Generate panel (stub) */}
                {mediaSource === 'generate' && (
                  <div className="rounded-lg border-2 border-dashed border-gray-200 p-5 text-center">
                    <Zap01 className="size-6 mx-auto text-gray-300 mb-2" />
                    <div className="text-sm font-semibold text-gray-600 mb-1">AI Media Generation</div>
                    <div className="text-xs text-gray-400">Coming soon — generate images & videos from text prompts.</div>
                  </div>
                )}
              </div>

              {/* Schedule picker + Post button */}
              <div className="bg-white rounded-xl border border-gray-200 p-4">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">When to Post</div>
                <div className="flex gap-2 mb-3">
                  <Button
                    size="sm"
                    color={scheduleMode === 'now' ? 'primary-teal' : 'secondary'}
                    iconLeading={Send01}
                    onClick={() => setScheduleMode('now')}
                    className="flex-1 justify-center"
                  >
                    Post Now
                  </Button>
                  <Button
                    size="sm"
                    color={scheduleMode === 'later' ? 'primary-teal' : 'secondary'}
                    iconLeading={Calendar}
                    onClick={() => setScheduleMode('later')}
                    className="flex-1 justify-center"
                  >
                    Schedule
                  </Button>
                </div>
                {scheduleMode === 'later' && (
                  <input
                    type="datetime-local"
                    value={scheduleAt}
                    onChange={(e) => setScheduleAt(e.target.value)}
                    min={new Date(Date.now() + 60000).toISOString().slice(0, 16)}
                    className="w-full text-sm px-3 py-2 rounded-lg border border-gray-200 focus:outline-none focus:border-[#5DCAA5] mb-3"
                  />
                )}
                <Button
                  size="lg"
                  color="primary"
                  iconLeading={scheduleMode === 'later' ? Calendar : Send01}
                  onClick={handlePost}
                  isDisabled={posting || !content.trim() || selectedPlatforms.length === 0}
                  isLoading={posting}
                  className="w-full justify-center"
                >
                  {posting ? 'Posting...' : scheduleMode === 'later' ? 'Schedule Post' : 'Post Now'}
                </Button>
              </div>
            </div>

            {/* Right — Previews */}
            <div className="lg:col-span-2 flex flex-col gap-3">
              <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-1">Live Previews</div>
              {selectedPlatforms.length === 0 ? (
                <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
                  <div className="text-3xl mb-2">📱</div>
                  <p className="text-sm text-gray-400">Select platforms to see how your post will look</p>
                </div>
              ) : (
                selectedPlatforms.map((id, i) => {
                  const p = PLATFORMS.find((pl) => pl.id === id);
                  if (!p) return null;
                  return (
                    <div key={id} style={{ animation: `fadeUp 0.25s var(--ease-out) ${i * 0.06}s both` }}>
                      <PlatformPreview platform={p} content={content} />
                    </div>
                  );
                })
              )}

              {/* AI Tips */}
              {content.length > 20 && (
                <div className="bg-[#6B5CE7]/5 rounded-xl border border-[#6B5CE7]/20 p-3 mt-2">
                  <div className="text-xs font-bold text-[#6B5CE7] mb-1.5">✨ AI Optimization Tips</div>
                  <div className="text-xs text-gray-600 space-y-1">
                    {selectedPlatforms.includes('x') && content.length > 280 && (
                      <div className="flex gap-1"><span className="text-amber-500">⚠</span> X/Twitter: {content.length - 280} chars over limit — click AI to trim.</div>
                    )}
                    {selectedPlatforms.includes('tiktok') && content.length > 150 && (
                      <div className="flex gap-1"><span className="text-amber-500">⚠</span> TikTok: Caption exceeds 150 chars.</div>
                    )}
                    {!content.includes('#') && selectedPlatforms.some((id) => ['linkedin', 'instagram'].includes(id)) && (
                      <div className="flex gap-1"><span className="text-[#5DCAA5]">💡</span> Add hashtags to boost discoverability.</div>
                    )}
                    {content.length > 50 && (
                      <div className="flex gap-1"><span className="text-[#5DCAA5]">💡</span> Click ✨ AI to optimize content per platform.</div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════
            SCHEDULED POSTS TAB
        ══════════════════════════════════════════════════ */}
        {tab === 'scheduled' && (
          <div>
            {/* Filter */}
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <button
                onClick={() => setScheduleFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${scheduleFilter === 'all' ? 'bg-[#5DCAA5] border-[#5DCAA5] text-white' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
              >
                All Platforms
              </button>
              {PLATFORMS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setScheduleFilter(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${scheduleFilter === p.id ? 'bg-[#5DCAA5] border-[#5DCAA5] text-white' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                >
                  {p.icon} {p.name.split(' ')[0]}
                </button>
              ))}
            </div>

            {filteredScheduled.filter((p) => p.status === 'scheduled').length === 0 ? (
              <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
                <div className="text-4xl mb-3">🕐</div>
                <div className="font-semibold text-gray-700 mb-1">No scheduled posts</div>
                <p className="text-sm text-gray-400 mb-4">Go to Compose, write your content, pick "Schedule" and set a date.</p>
                <Button onClick={() => setTab('compose')} color="primary-teal" size="md">
                  Compose a Post
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {filteredScheduled
                  .filter((p) => p.status === 'scheduled')
                  .sort((a, b) => new Date(a.scheduledFor).getTime() - new Date(b.scheduledFor).getTime())
                  .map((post, i) => (
                    <div key={post.id}
                      className="bg-white rounded-xl border border-gray-200 p-4 hover-lift"
                      style={{ animation: `fadeUp 0.25s var(--ease-out) ${i * 0.06}s both` }}>
                      <div className="flex items-start gap-3">
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-gray-700 leading-relaxed line-clamp-2 mb-2">{post.content}</p>
                          <div className="flex flex-wrap items-center gap-2">
                            {post.platforms.map((id) => {
                              const p = PLATFORMS.find((pl) => pl.id === id);
                              return (
                                <span key={id} className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                                  {p?.icon} {p?.name.split(' ')[0]}
                                </span>
                              );
                            })}
                            <span className="text-xs text-[#0F8A8A] font-semibold">
                              🕐 {new Date(post.scheduledFor).toLocaleString()}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-col gap-1.5 shrink-0">
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#6B5CE7]/10 text-[#6B5CE7] text-center">scheduled</span>
                          <button
                            onClick={() => cancelScheduled(post.id)}
                            className="text-[11px] font-semibold px-2 py-1 rounded-lg border border-red-200 text-red-500 hover:bg-red-50 transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════
            HISTORY TAB
        ══════════════════════════════════════════════════ */}
        {tab === 'history' && (
          <div>
            {/* Filter */}
            <div className="flex items-center gap-2 mb-4 flex-wrap">
              <button
                onClick={() => setHistoryFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${historyFilter === 'all' ? 'bg-[#5DCAA5] border-[#5DCAA5] text-white' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
              >
                All Platforms
              </button>
              {PLATFORMS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setHistoryFilter(p.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${historyFilter === p.id ? 'bg-[#5DCAA5] border-[#5DCAA5] text-white' : 'border-gray-200 text-gray-500 hover:bg-gray-50'}`}
                >
                  {p.icon} {p.name.split(' ')[0]}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-3">
              {filteredHistory.map((post, i) => (
                <div key={post.id}
                  className="bg-white rounded-xl border border-gray-200 p-4 hover-lift"
                  style={{ animation: `fadeUp 0.25s var(--ease-out) ${i * 0.06}s both` }}>
                  <div className="flex items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-gray-700 leading-relaxed mb-2">{post.content}</p>
                      <div className="flex flex-wrap items-center gap-2 mb-3">
                        {post.platforms.map((id) => {
                          const p = PLATFORMS.find((pl) => pl.id === id);
                          return (
                            <span key={id} className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">
                              {p?.icon} {p?.name.split(' ')[0]}
                            </span>
                          );
                        })}
                        <span className="text-xs text-gray-400">
                          {new Date(post.postedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                      {/* Metrics */}
                      <div className="flex gap-4">
                        <div className="text-center">
                          <div className="text-base font-bold text-gray-800">{post.metrics.likes.toLocaleString()}</div>
                          <div className="text-[10px] text-gray-400">Likes</div>
                        </div>
                        <div className="text-center">
                          <div className="text-base font-bold text-gray-800">{post.metrics.comments.toLocaleString()}</div>
                          <div className="text-[10px] text-gray-400">Comments</div>
                        </div>
                        <div className="text-center">
                          <div className="text-base font-bold text-gray-800">{post.metrics.shares.toLocaleString()}</div>
                          <div className="text-[10px] text-gray-400">Shares</div>
                        </div>
                        <div className="text-center">
                          <div className="text-base font-bold text-[#5DCAA5]">{post.metrics.views.toLocaleString()}</div>
                          <div className="text-[10px] text-gray-400">Views</div>
                        </div>
                      </div>
                    </div>
                    <div className="shrink-0">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#5DCAA5]/10 text-[#5DCAA5]">posted</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════
            ANALYTICS TAB
        ══════════════════════════════════════════════════ */}
        {tab === 'analytics' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Posts per platform bar chart */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="text-sm font-bold text-gray-800 mb-4">Posts by Platform</div>
              <div className="flex flex-col gap-3">
                {ANALYTICS_DATA.postsPerPlatform.map((d, i) => {
                  const p = PLATFORMS.find((pl) => pl.id === d.platform)!;
                  const pct = (d.count / maxCount) * 100;
                  return (
                    <div key={d.platform} style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.05}s both` }}>
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-semibold text-gray-700">{p?.icon} {p?.name.split('/')[0].trim()}</span>
                        <span className="text-xs font-bold text-gray-500">{d.count} posts</span>
                      </div>
                      <div className="h-2 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{ width: `${pct}%`, backgroundColor: d.color, animation: `scaleIn 0.5s var(--ease-out) ${i * 0.1}s both` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Total engagement summary */}
            <div className="bg-white rounded-xl border border-gray-200 p-5">
              <div className="text-sm font-bold text-gray-800 mb-4">Total Engagement</div>
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: 'Total Posts', value: '62', icon: '📝', color: '#0F8A8A' },
                  { label: 'Total Likes', value: '8.4K', icon: '❤️', color: '#E4405F' },
                  { label: 'Total Comments', value: '1.2K', icon: '💬', color: '#6B5CE7' },
                  { label: 'Total Views', value: '142K', icon: '👁️', color: '#5DCAA5' },
                ].map((stat, i) => (
                  <div key={stat.label}
                    className="p-3 rounded-xl bg-gray-50 border border-gray-100"
                    style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.07}s both` }}>
                    <div className="text-lg mb-0.5">{stat.icon}</div>
                    <div className="text-xl font-bold" style={{ color: stat.color }}>{stat.value}</div>
                    <div className="text-[11px] text-gray-400">{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Best posting times heatmap */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:col-span-2">
              <div className="text-sm font-bold text-gray-800 mb-4">Best Posting Times — Engagement Heatmap</div>
              <div className="overflow-x-auto">
                <div className="min-w-[400px]">
                  {/* Hour labels */}
                  <div className="flex items-center mb-1">
                    <div className="w-10 shrink-0" />
                    {HEATMAP_HOURS.map((h) => (
                      <div key={h} className="flex-1 text-[10px] text-gray-400 text-center font-semibold">{h}</div>
                    ))}
                  </div>
                  {/* Grid */}
                  {ANALYTICS_DATA.heatmap.map((row, rowIdx) => (
                    <div key={rowIdx} className="flex items-center gap-0.5 mb-0.5">
                      <div className="w-10 shrink-0 text-[10px] text-gray-400 font-semibold">{HEATMAP_DAYS[rowIdx]}</div>
                      {row.map((val, colIdx) => {
                        const alpha = val === 0 ? 0.05 : val / 6;
                        return (
                          <div
                            key={colIdx}
                            title={`${HEATMAP_DAYS[rowIdx]} ${HEATMAP_HOURS[colIdx]}: ${val === 0 ? 'Low' : val < 3 ? 'Medium' : 'High'} engagement`}
                            className="flex-1 aspect-square rounded-sm transition-all hover:scale-110 cursor-default"
                            style={{ backgroundColor: `rgba(93, 202, 165, ${alpha})` }}
                          />
                        );
                      })}
                    </div>
                  ))}
                  <div className="flex items-center gap-2 mt-3 justify-end">
                    <span className="text-[10px] text-gray-400">Low</span>
                    {[0.1, 0.3, 0.5, 0.7, 1].map((a) => (
                      <div key={a} className="w-4 h-4 rounded-sm" style={{ backgroundColor: `rgba(93, 202, 165, ${a})` }} />
                    ))}
                    <span className="text-[10px] text-gray-400">High</span>
                  </div>
                </div>
              </div>
              <p className="text-[11px] text-gray-400 mt-3">Best times: Tue–Thu 9am–12pm show highest engagement across all platforms.</p>
            </div>

            {/* Best performing posts */}
            <div className="bg-white rounded-xl border border-gray-200 p-5 md:col-span-2">
              <div className="text-sm font-bold text-gray-800 mb-4">Best Performing Posts</div>
              <div className="flex flex-col gap-3">
                {[...posted].sort((a, b) => b.metrics.views - a.metrics.views).slice(0, 3).map((post, i) => (
                  <div key={post.id}
                    className="flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-100"
                    style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.08}s both` }}>
                    <div className="text-lg font-bold text-gray-300 w-6 shrink-0">#{i + 1}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs text-gray-600 line-clamp-1">{post.content}</p>
                      <div className="flex gap-1 mt-1">
                        {post.platforms.map((id) => {
                          const p = PLATFORMS.find((pl) => pl.id === id);
                          return <span key={id} className="text-[10px]">{p?.icon}</span>;
                        })}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-[#5DCAA5]">{post.metrics.views.toLocaleString()} views</div>
                      <div className="text-[10px] text-gray-400">{post.metrics.likes} likes · {post.metrics.comments} comments</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ══════════════════════════════════════════════════
            CONNECT PLATFORMS TAB
        ══════════════════════════════════════════════════ */}
        {tab === 'connect' && (
          <div>
            {/* Composio info banner */}
            <div className="bg-[#6B5CE7]/5 rounded-xl border border-[#6B5CE7]/20 p-4 mb-6 flex items-start gap-3">
              <span className="text-2xl shrink-0">🔌</span>
              <div>
                <div className="font-semibold text-sm text-[#6B5CE7] mb-1">Powered by Composio OAuth</div>
                <p className="text-xs text-gray-600 leading-relaxed">
                  BOSS Social uses <strong>Composio</strong> to handle OAuth connections to all platforms. Composio manages token refresh, rate limits, and platform API changes automatically.
                </p>
                <div className="flex items-center gap-2 mt-2">
                  <a href="https://composio.dev" target="_blank" rel="noopener noreferrer"
                    className="text-xs font-bold text-[#6B5CE7] hover:underline">
                    Get your Composio API key →
                  </a>
                  <span className="text-gray-300">·</span>
                  <span className="text-xs text-gray-400">Then add <code className="font-mono bg-gray-100 px-1 rounded">COMPOSIO_API_KEY</code> to your env</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {PLATFORMS.map((platform, i) => {
                const conn = getConnectionStatus(platform.id);
                const isConnected = conn?.connected;
                const needsReauth = conn?.needsReauth;

                return (
                  <div
                    key={platform.id}
                    className="bg-white rounded-xl border border-gray-200 p-5 hover-lift"
                    style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.07}s both` }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <div
                          className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
                          style={{ backgroundColor: platform.color + '15' }}
                        >
                          {platform.icon}
                        </div>
                        <div>
                          <div className="font-semibold text-sm">{platform.name}</div>
                          <div className="text-[11px] text-gray-400">{platform.description}</div>
                        </div>
                      </div>
                      <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-[#5DCAA5]' : needsReauth ? 'bg-amber-400' : 'bg-gray-300'}`} />
                    </div>

                    <div className="flex items-center gap-2 mb-3 text-[11px] text-gray-400">
                      <span>{platform.supportsImage ? '✓ Images' : '○ No images'}</span>
                      <span>·</span>
                      <span>{platform.supportsVideo ? '✓ Videos' : '○ No videos'}</span>
                      <span>·</span>
                      <span>{platform.maxLength.toLocaleString()} chars</span>
                    </div>

                    <div className="text-[10px] font-mono text-gray-300 mb-3">{platform.composioTool}</div>

                    {isConnected ? (
                      <div className="flex gap-2">
                        <div className="flex-1 text-center py-2 rounded-lg bg-[#5DCAA5]/10 text-[#0F8A8A] text-xs font-bold">
                          ✓ Connected
                        </div>
                        <button
                          onClick={() => toggleConnection(platform.id)}
                          className="px-3 py-2 rounded-lg border border-gray-200 text-xs text-gray-500 hover:border-red-300 hover:text-red-500 transition-all"
                        >
                          Disconnect
                        </button>
                      </div>
                    ) : needsReauth ? (
                      <button
                        onClick={() => toggleConnection(platform.id)}
                        className="w-full py-2 rounded-lg border border-amber-200 text-amber-600 text-xs font-bold hover:bg-amber-50 transition-all"
                      >
                        ⚠ Reconnect via Composio
                      </button>
                    ) : (
                      <button
                        onClick={() => toggleConnection(platform.id)}
                        className="w-full py-2 rounded-xl text-xs font-bold text-white transition-all hover:brightness-110"
                        style={{ backgroundColor: platform.color }}
                      >
                        Connect via Composio
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Setup guide */}
            <div className="mt-6 bg-white rounded-xl border border-gray-200 p-5">
              <div className="text-sm font-bold text-gray-800 mb-3">Setup Guide</div>
              <div className="flex flex-col gap-3">
                {[
                  { step: '1', title: 'Create Composio Account', desc: 'Sign up at composio.dev — free tier available', link: 'https://composio.dev', linkLabel: 'Sign up free' },
                  { step: '2', title: 'Get your API Key', desc: 'Dashboard → Settings → API Keys → Create new key', link: null, linkLabel: null },
                  { step: '3', title: 'Add to environment', desc: 'Add COMPOSIO_API_KEY=your_key to .env.local and redeploy', link: null, linkLabel: null },
                  { step: '4', title: 'Connect platforms above', desc: 'Click "Connect via Composio" for each platform — OAuth handled automatically', link: null, linkLabel: null },
                ].map((s, i) => (
                  <div key={s.step} className="flex gap-3"
                    style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.07}s both` }}>
                    <div className="w-6 h-6 rounded-full bg-[#5DCAA5]/10 text-[#0F8A8A] text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                      {s.step}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-gray-700">{s.title}</div>
                      <div className="text-xs text-gray-400">{s.desc}</div>
                      {s.link && (
                        <a href={s.link} target="_blank" rel="noopener noreferrer"
                          className="text-xs font-bold text-[#6B5CE7] hover:underline">
                          {s.linkLabel} →
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
