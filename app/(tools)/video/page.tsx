'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { supabase } from '@/lib/supabase';
import type { VideoComposition, VideoScene } from '@/lib/video/scene-generator';
import type { StockAsset } from '@/lib/media/types';
import { Button, Input } from '@/components/ui';
import { Badge, BadgeWithDot } from '@/components/ui';
import { FeaturedIcon, Textarea } from '@/components/ui';
import { Play, VideoRecorder, Trash01, Download01, Share06, MagicWand01 as Wand01, SearchMd, Film01 } from '@untitledui/icons';

// VideoPlayer uses requestAnimationFrame — load client-side only
const VideoPlayer = dynamic(() => import('@/components/video/VideoPlayer'), { ssr: false });
const MediaBrowser = dynamic(() => import('@/components/video/MediaBrowser'), { ssr: false });

// ── Cloudflare Media Storage ──────────────────────────────────
const MEDIA_WORKER = 'https://boss-media.cendien.workers.dev';

interface SavedVideo {
  id: string;
  title: string;
  composition: VideoComposition;
  createdAt: string;
  scenes?: number;
  duration?: number;
}

async function cfSave(video: { title: string; composition: VideoComposition; userId?: string }): Promise<string> {
  const res = await fetch(`${MEDIA_WORKER}/save`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Boss-User': video.userId || 'anonymous' },
    body: JSON.stringify({ type: 'video', title: video.title, data: { composition: video.composition }, isPublic: true }),
  });
  const data = await res.json();
  return data.id || '';
}

async function cfList(userId?: string): Promise<SavedVideo[]> {
  const res = await fetch(`${MEDIA_WORKER}/list?type=video&userId=${userId || 'anonymous'}`);
  const data = await res.json();
  return (data.items || []).map((item: any) => ({
    id: item.id,
    title: item.title,
    createdAt: item.createdAt,
    scenes: item.scenes,
    duration: item.duration,
    composition: null as any, // loaded on demand
  }));
}

async function cfGet(id: string): Promise<SavedVideo | null> {
  const res = await fetch(`${MEDIA_WORKER}/get/${id}`);
  if (!res.ok) return null;
  const item = await res.json();
  return {
    id: item.id,
    title: item.title,
    composition: item.data?.composition || item.data,
    createdAt: item.createdAt,
    scenes: item.data?.composition?.scenes?.length || 0,
    duration: item.data?.composition?.totalDuration || 0,
  };
}

async function cfDelete(id: string): Promise<void> {
  await fetch(`${MEDIA_WORKER}/delete/${id}`, { method: 'DELETE' });
}

/* ── Prompt Gallery ────────────────────────────────────────── */
interface VideoTemplate {
  id: string;
  title: string;
  prompt: string;
  pipeline: string;
  tier: 'free' | 'basic' | 'premium';
  duration: string;
  cost: string;
  time: string;
  audience?: string;
  tags: string[];
}

const TEMPLATES: VideoTemplate[] = [
  // ── Zero Cost (Free) ─────────────────────────
  {
    id: 'data-explainer',
    title: 'Data Explainer',
    prompt: 'Make a 45-second animated explainer about why the sky is blue. Use data visualization and animated text — no images needed, just charts, stat cards, and typography.',
    pipeline: 'animated-explainer',
    tier: 'free',
    duration: '45s',
    cost: '$0',
    time: '5-10 min',
    tags: ['education', 'data-viz', 'animated'],
  },
  {
    id: 'quick-fact',
    title: 'Quick Fact Video',
    prompt: 'Create a 60-second data-driven video about coffee consumption around the world. Include bar charts comparing countries and a pie chart of coffee types.',
    pipeline: 'animated-explainer',
    tier: 'free',
    duration: '60s',
    cost: '$0',
    time: '8-12 min',
    tags: ['data-viz', 'social', 'facts'],
  },
  {
    id: 'history-explainer',
    title: 'History Explainer',
    prompt: 'Make a short explainer about how the internet works, with narration and animated captions. Keep it under 60 seconds.',
    pipeline: 'animated-explainer',
    tier: 'free',
    duration: '60s',
    cost: '$0',
    time: '8-12 min',
    tags: ['education', 'tech', 'history'],
  },
  {
    id: 'dev-education',
    title: 'Developer Education',
    prompt: 'Create a 90-second animated explainer about how Git rebase works. Use animated diagrams and comparison cards to show rebase vs merge. Target audience: junior developers.',
    pipeline: 'animated-explainer',
    tier: 'free',
    duration: '90s',
    cost: '$0',
    time: '10-15 min',
    tags: ['developer', 'education', 'tech'],
  },
  {
    id: 'startup-pitch',
    title: 'Startup Pitch Deck',
    prompt: 'Create a 40-second animated pitch deck for a SaaS startup. Include traction metrics, revenue donut chart, customer testimonial card, and a compelling CTA.',
    pipeline: 'animated-explainer',
    tier: 'free',
    duration: '40s',
    cost: '$0',
    time: '5-10 min',
    tags: ['startup', 'pitch', 'business'],
  },
  // ── Basic ($0.15-$1.00) ──────────────────────
  {
    id: 'science-explainer',
    title: 'Science Explainer',
    prompt: 'Create an animated explainer about how CRISPR gene editing works, with AI-generated visuals of DNA and cell diagrams. Make it 90 seconds, educational but exciting.',
    pipeline: 'animated-explainer',
    tier: 'basic',
    duration: '90s',
    cost: '~$0.80',
    time: '15-20 min',
    tags: ['science', 'education', 'AI visuals'],
  },
  {
    id: 'product-teaser',
    title: 'Product Launch Teaser',
    prompt: 'Make a product launch teaser for a fictional smart water bottle called AquaPulse. 45 seconds, modern and minimal, with AI-generated product shots.',
    pipeline: 'cinematic',
    tier: 'basic',
    duration: '45s',
    cost: '~$0.60',
    time: '12-18 min',
    tags: ['product', 'marketing', 'launch'],
  },
  {
    id: 'marketing-explainer',
    title: 'Marketing Explainer',
    prompt: 'Build a 90-second explainer about the psychology of color in marketing. Use AI-generated images showing color associations and include data about color impact on purchasing decisions.',
    pipeline: 'animated-explainer',
    tier: 'basic',
    duration: '90s',
    cost: '~$1.00',
    time: '15-20 min',
    tags: ['marketing', 'psychology', 'business'],
  },
  {
    id: 'ghibli-fantasy',
    title: 'Ghibli Fantasy World',
    prompt: 'Create a 30-second Ghibli-style animated video of a magical floating library in the clouds at golden hour. Books drift between shelves, warm light streams through stained glass windows, and a small cat naps on a reading desk.',
    pipeline: 'animation',
    tier: 'basic',
    duration: '30s',
    cost: '~$0.15',
    time: '10-15 min',
    tags: ['anime', 'ghibli', 'fantasy', 'animation'],
  },
  {
    id: 'underwater-temple',
    title: 'Underwater Exploration',
    prompt: 'Make a 30-second anime-style animation of an underwater temple with bioluminescent coral, ancient ruins covered in sea moss, luminous jellyfish drifting past stone pillars, and shafts of sunlight piercing the deep blue.',
    pipeline: 'animation',
    tier: 'basic',
    duration: '30s',
    cost: '~$0.15',
    time: '10-15 min',
    tags: ['anime', 'underwater', 'cinematic'],
  },
  {
    id: 'steampunk-city',
    title: 'Steampunk Cityscape',
    prompt: 'Make a 30-second anime-style animation of a steampunk city at dusk — airships floating between brass towers, steam rising from street vents, clockwork birds perching on copper lampposts, and a lone inventor walking home.',
    pipeline: 'animation',
    tier: 'basic',
    duration: '30s',
    cost: '~$0.15',
    time: '10-15 min',
    tags: ['anime', 'steampunk', 'cinematic'],
  },
  // ── Premium ($1-$3) ──────────────────────────
  {
    id: 'cinematic-trailer',
    title: 'Cinematic Sci-Fi Trailer',
    prompt: 'Create a cinematic 30-second trailer for a sci-fi concept: humanity receives a warning from 1000 years in the future. Use motion video clips, a cinematic soundtrack, and dramatic title cards.',
    pipeline: 'cinematic',
    tier: 'premium',
    duration: '30s',
    cost: '~$2.50',
    time: '25-40 min',
    tags: ['cinematic', 'sci-fi', 'trailer'],
  },
  {
    id: 'avatar-spokesperson',
    title: 'AI Avatar Spokesperson',
    prompt: 'Create a 60-second avatar spokesperson video announcing a company rebrand. Professional tone, clean background, with animated text overlays showing the new brand values.',
    pipeline: 'avatar-spokesperson',
    tier: 'premium',
    duration: '60s',
    cost: '~$1.50',
    time: '15-25 min',
    tags: ['avatar', 'corporate', 'announcement'],
  },
  {
    id: 'premium-explainer',
    title: 'Premium Animated Explainer',
    prompt: 'Make a 90-second animated explainer about quantum computing for middle school students. Use a fun narrator voice, custom soundtrack, and AI-generated visuals of qubits and quantum gates.',
    pipeline: 'animated-explainer',
    tier: 'premium',
    duration: '90s',
    cost: '~$2.00',
    time: '20-30 min',
    tags: ['education', 'premium', 'science'],
  },
  // ── Audience-Specific ────────────────────────
  {
    id: 'teacher-photosynthesis',
    title: 'For Teachers: Photosynthesis',
    prompt: 'Create a 3-minute animated explainer about photosynthesis for 8th graders. Make it fun and visual — use diagrams, charts showing energy conversion, and a friendly narrator voice.',
    pipeline: 'animated-explainer',
    tier: 'basic',
    duration: '3 min',
    cost: '~$1.50',
    time: '20-30 min',
    audience: 'Teachers',
    tags: ['education', 'teacher', 'biology'],
  },
  {
    id: 'devrel-api-demo',
    title: 'For DevRel: API Demo',
    prompt: 'Make a 60-second product demo video for our new REST API. Show the request/response flow with animated diagrams, include latency benchmarks as bar charts, and end with a quick start code snippet.',
    pipeline: 'screen-demo',
    tier: 'basic',
    duration: '60s',
    cost: '~$0.80',
    time: '12-18 min',
    audience: 'Developer Advocates',
    tags: ['developer', 'API', 'demo'],
  },
  {
    id: 'indie-hacker-launch',
    title: 'For Indie Hackers: Launch Video',
    prompt: 'Create a 30-second Product Hunt launch video for my SaaS tool that helps teams track OKRs. Show 3 key features with animated stat cards and comparison views. Upbeat, modern.',
    pipeline: 'animated-explainer',
    tier: 'free',
    duration: '30s',
    cost: '$0',
    time: '5-10 min',
    audience: 'Indie Hackers',
    tags: ['startup', 'launch', 'ProductHunt'],
  },
  {
    id: 'blog-to-video',
    title: 'Blog Post to Video',
    prompt: 'Take my recent blog post about AI trends in 2026 and turn it into a 90-second video. Research current data to ground it, use animated charts for the statistics, and add a conversational narrator.',
    pipeline: 'animated-explainer',
    tier: 'basic',
    duration: '90s',
    cost: '~$1.00',
    time: '15-20 min',
    audience: 'Content Creators',
    tags: ['content', 'blog', 'repurpose'],
  },
];

const PIPELINE_INFO: Record<string, { icon: string; color: string }> = {
  'animated-explainer': { icon: '📊', color: '#6B5CE7' },
  'animation': { icon: '🎨', color: '#EC4899' },
  'cinematic': { icon: '🎬', color: '#D85A30' },
  'avatar-spokesperson': { icon: '🗣️', color: '#2563EB' },
  'screen-demo': { icon: '🖥️', color: '#059669' },
  'talking-head': { icon: '🎙️', color: '#0F8A8A' },
  'clip-factory': { icon: '✂️', color: '#E8C86A' },
  'podcast-repurpose': { icon: '🎧', color: '#7C3AED' },
  'localization-dub': { icon: '🌍', color: '#0EA5E9' },
  'hybrid': { icon: '🔀', color: '#F59E0B' },
};

const TIER_STYLES = {
  free: { bg: 'bg-green-50', text: 'text-green-700', border: 'border-green-200', label: 'Free' },
  basic: { bg: 'bg-blue-50', text: 'text-blue-700', border: 'border-blue-200', label: '$0.15-1' },
  premium: { bg: 'bg-purple-50', text: 'text-purple-700', border: 'border-purple-200', label: '$1-3' },
};

// ── Generation progress steps ─────────────────────────────────
const GEN_STEPS = [
  { label: 'Analyzing prompt...', delay: 0, duration: 1800 },
  { label: 'Planning scenes...', delay: 1800, duration: 1800 },
  { label: 'Generating narration script...', delay: 3600, duration: 2000 },
  { label: 'Composing video...', delay: 5600, duration: 2400 },
];

function fmtTime(s: number) {
  const m = Math.floor(s / 60), sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  } catch {
    return iso;
  }
}

// ── Toast ─────────────────────────────────────────────────────
function Toast({ msg, onDone }: { msg: string; onDone: () => void }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2800);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 px-4 py-2.5 rounded-full shadow-xl text-sm font-semibold text-white"
      style={{
        background: 'linear-gradient(135deg, #6B5CE7, #5DCAA5)',
        boxShadow: '0 8px 32px rgba(107,92,231,0.4)',
        animation: 'fadeUp 0.3s ease',
      }}
    >
      <span>✓</span> {msg}
    </div>
  );
}

// ── Saved Video Card ──────────────────────────────────────────
function SavedVideoCard({
  video,
  onPlay,
  onDelete,
  onShare,
}: {
  video: SavedVideo;
  onPlay: () => void;
  onDelete: () => void;
  onShare: () => void;
}) {
  const dur = video.composition?.totalDuration ?? 0;
  const sceneCount = video.composition?.scenes?.length ?? 0;
  const primaryColor = video.composition?.style?.primaryColor ?? '#6B5CE7';
  const [sharing, setSharing] = useState(false);
  const [sharedUrl, setSharedUrl] = useState('');
  const [shareTooltip, setShareTooltip] = useState(false);

  async function handleShareClick() {
    if (sharedUrl) {
      navigator.clipboard.writeText(sharedUrl);
      setShareTooltip(true);
      setTimeout(() => setShareTooltip(false), 2000);
      return;
    }
    setSharing(true);
    try {
      const res = await fetch('/api/video/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: video.id, title: video.title }),
      });
      if (res.ok) {
        const data = await res.json();
        const url = data.shortUrl ?? `${window.location.origin}/s/video/${video.id}`;
        setSharedUrl(url);
        navigator.clipboard.writeText(url);
        setShareTooltip(true);
        setTimeout(() => setShareTooltip(false), 2500);
      } else {
        onShare(); // fall back to parent handler
      }
    } catch {
      onShare();
    }
    setSharing(false);
  }

  return (
    <div
      className="bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-[#6B5CE7]/30 transition-all group"
      style={{ animation: 'fadeUp 0.3s ease' }}
    >
      {/* Thumbnail */}
      <div
        className="relative w-full cursor-pointer"
        style={{
          aspectRatio: '16/9',
          background: `linear-gradient(135deg, ${primaryColor}22, ${primaryColor}44)`,
        }}
        onClick={onPlay}
      >
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center"
            style={{ background: primaryColor }}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="white">
              <path d="M3 2l9 5-9 5z" />
            </svg>
          </div>
          <div className="text-[10px] font-semibold" style={{ color: primaryColor }}>
            {sceneCount} scenes · {fmtTime(dur)}
          </div>
        </div>
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
          <div className="text-white text-xs font-semibold">Play</div>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <div className="text-sm font-semibold text-gray-800 truncate mb-0.5">{video.title}</div>
        <div className="text-[10px] text-gray-400 mb-3">{fmtDate(video.createdAt)}</div>

        {/* Short URL display (after share) */}
        {sharedUrl && (
          <div
            className="mb-2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg cursor-pointer"
            style={{ background: `${primaryColor}10`, border: `1px solid ${primaryColor}30` }}
            onClick={handleShareClick}
            title="Click to copy"
          >
            <svg width="10" height="10" viewBox="0 0 16 16" fill={primaryColor} className="shrink-0">
              <path d="M6.75 3.5H4.5a1 1 0 00-1 1v7a1 1 0 001 1h7a1 1 0 001-1V9.25M10.5 2h3.5v3.5M10 6.5l4-4" stroke={primaryColor} strokeWidth="1.5" fill="none" strokeLinecap="round"/>
            </svg>
            <span className="text-[9px] font-mono truncate" style={{ color: primaryColor }}>
              {sharedUrl.replace('https://', '')}
            </span>
            <span className="text-[9px] shrink-0" style={{ color: primaryColor }}>
              {shareTooltip ? '✓' : 'copy'}
            </span>
          </div>
        )}

        <div className="flex gap-1">
          <button
            onClick={onPlay}
            className="flex-1 text-[10px] font-semibold px-2.5 py-1.5 rounded-lg text-white transition-colors"
            style={{ background: primaryColor }}
          >
            Play
          </button>
          <button
            onClick={handleShareClick}
            disabled={sharing}
            className="relative text-[10px] px-2.5 py-1.5 rounded-lg border transition-colors disabled:opacity-60"
            style={shareTooltip
              ? { borderColor: `${primaryColor}60`, color: primaryColor, background: `${primaryColor}10` }
              : { borderColor: '#e5e7eb', color: '#6b7280' }
            }
          >
            {sharing ? '...' : shareTooltip ? '✓ Copied!' : sharedUrl ? '🔗 Copy' : '🔗 Share'}
          </button>
          <button
            onClick={onDelete}
            className="text-[10px] px-2.5 py-1.5 rounded-lg border border-gray-200 text-red-400 hover:bg-red-50 hover:border-red-200 transition-colors"
          >
            Delete
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Stock Media Panel ─────────────────────────────────────────

const SOURCE_LABELS: Record<string, string> = {
  pexels: 'Pexels',
  pixabay: 'Pixabay',
  unsplash: 'Unsplash',
  mixkit: 'Mixkit',
  coverr: 'Coverr',
  stocksnap: 'StockSnap',
  reshot: 'Reshot',
  freepik: 'Freepik',
};

const STOCK_SUGGESTIONS = ['dark abstract tech', 'cinematic nature', 'urban drone', 'business b-roll'];

type StockFilters = {
  types: 'all' | 'video' | 'photo';
  aspect: 'any' | '16:9' | '9:16' | '1:1' | '4:5';
  duration: 'any' | 'short' | 'medium' | 'long';
  mood: 'any' | 'dark' | 'tech' | 'nature' | 'corporate' | 'cinematic';
};

function StockCard({
  asset,
  adding,
  onAdd,
}: {
  asset: StockAsset;
  adding: boolean;
  onAdd: (asset: StockAsset) => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const isVideo = asset.type === 'video';

  const handleEnter = () => {
    if (isVideo && videoRef.current) {
      videoRef.current.play().catch(() => { /* ignore autoplay failures */ });
    }
  };
  const handleLeave = () => {
    if (isVideo && videoRef.current) {
      videoRef.current.pause();
      videoRef.current.currentTime = 0;
    }
  };

  const formatDuration = (sec?: number) => {
    if (!sec) return '';
    if (sec < 60) return `${Math.round(sec)}s`;
    const m = Math.floor(sec / 60);
    const s = Math.round(sec % 60);
    return `${m}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div
      className="group relative bg-white border border-gray-200 rounded-xl overflow-hidden hover:border-[#6B5CE7]/40 hover-lift transition-all"
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}
    >
      <div className="relative w-full bg-gray-50" style={{ aspectRatio: '16/9' }}>
        {isVideo ? (
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            preload="metadata"
            poster={asset.thumbnailUrl}
            src={asset.previewUrl || asset.downloadUrl}
            className="absolute inset-0 w-full h-full object-cover"
          />
        ) : (
          <img
            src={asset.thumbnailUrl}
            alt={asset.title || asset.description || 'Stock asset'}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover"
          />
        )}

        {/* Hover overlay */}
        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex flex-col justify-between p-2 opacity-0 group-hover:opacity-100">
          <div className="flex justify-between items-start gap-1">
            {isVideo && asset.durationSec && (
              <span className="text-[9px] font-semibold text-white bg-black/60 px-1.5 py-0.5 rounded">
                {formatDuration(asset.durationSec)}
              </span>
            )}
            <span className="ml-auto text-[9px] font-semibold text-white bg-[#6B5CE7]/90 px-1.5 py-0.5 rounded capitalize">
              {SOURCE_LABELS[asset.source] || asset.source}
            </span>
          </div>
          <button
            onClick={(e) => { e.stopPropagation(); onAdd(asset); }}
            disabled={adding}
            className="self-center text-[10px] font-bold px-3 py-1.5 rounded-lg bg-[#5DCAA5] text-white hover:bg-[#0F8A8A] transition-colors disabled:opacity-60"
          >
            {adding ? 'Adding…' : '+ Add to composition'}
          </button>
        </div>

        {/* Persistent source chip (subtle) */}
        {!isVideo && (
          <div className="absolute top-1.5 right-1.5 opacity-0 group-hover:opacity-0" />
        )}
      </div>

      {/* Bottom strip */}
      <div className="p-2">
        <div className="text-[11px] font-semibold text-gray-700 truncate" title={asset.title}>
          {asset.title || 'Untitled'}
        </div>
        {asset.attribution?.name && (
          <div className="text-[9px] text-gray-400 truncate">
            by {asset.attribution.name}
          </div>
        )}
      </div>
    </div>
  );
}

function StockPanel({
  query,
  setQuery,
  results,
  loading,
  filters,
  setFilters,
  errors,
  bySource,
  adding,
  onAdd,
  hasComposition,
}: {
  query: string;
  setQuery: (q: string) => void;
  results: StockAsset[];
  loading: boolean;
  filters: StockFilters;
  setFilters: (f: StockFilters) => void;
  errors: Array<{ source: string; message: string }>;
  bySource: Record<string, number>;
  adding: string | null;
  onAdd: (asset: StockAsset) => void;
  hasComposition: boolean;
}) {
  const typeChips: Array<{ key: StockFilters['types']; label: string }> = [
    { key: 'all', label: 'All' },
    { key: 'video', label: 'Video' },
    { key: 'photo', label: 'Photo' },
  ];
  const aspectChips: Array<{ key: StockFilters['aspect']; label: string }> = [
    { key: 'any', label: 'Any' },
    { key: '16:9', label: '16:9' },
    { key: '9:16', label: '9:16' },
    { key: '1:1', label: '1:1' },
    { key: '4:5', label: '4:5' },
  ];
  const durationChips: Array<{ key: StockFilters['duration']; label: string }> = [
    { key: 'any', label: 'Any' },
    { key: 'short', label: '< 10s' },
    { key: 'medium', label: '10-30s' },
    { key: 'long', label: '30s+' },
  ];
  const moodChips: Array<{ key: StockFilters['mood']; label: string }> = [
    { key: 'any', label: 'Any' },
    { key: 'dark', label: 'Dark' },
    { key: 'tech', label: 'Tech' },
    { key: 'nature', label: 'Nature' },
    { key: 'corporate', label: 'Corporate' },
    { key: 'cinematic', label: 'Cinematic' },
  ];

  const chipClass = (active: boolean) =>
    `text-[11px] px-2.5 py-1 rounded-full font-medium transition-colors border ${
      active
        ? 'bg-[#6B5CE7] text-white border-[#6B5CE7]'
        : 'bg-white text-gray-500 border-gray-200 hover:border-[#6B5CE7]/40 hover:text-gray-700'
    }`;

  const totalSourceCount = Object.values(bySource).reduce((a, b) => a + (b || 0), 0);

  return (
    <div style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <div className="text-sm font-bold text-gray-800 flex items-center gap-2">
            <Film01 className="size-4 text-[#6B5CE7]" />
            Stock Media Search
          </div>
          <div className="text-xs text-gray-400 mt-0.5">
            Search across Pexels, Pixabay, Unsplash, Mixkit, Coverr, StockSnap, Reshot, and Freepik.
          </div>
        </div>
        {hasComposition && (
          <Badge color="success" size="sm">Active composition ready</Badge>
        )}
      </div>

      {/* Search bar */}
      <div className="mb-3">
        <Input
          icon={SearchMd}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search Pexels, Mixkit, Coverr, Pixabay, Unsplash..."
        />
      </div>

      {/* Filter row */}
      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-semibold text-gray-400 uppercase w-16">Type</span>
          {typeChips.map(c => (
            <button key={c.key} onClick={() => setFilters({ ...filters, types: c.key })} className={chipClass(filters.types === c.key)}>
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-semibold text-gray-400 uppercase w-16">Aspect</span>
          {aspectChips.map(c => (
            <button key={c.key} onClick={() => setFilters({ ...filters, aspect: c.key })} className={chipClass(filters.aspect === c.key)}>
              {c.label}
            </button>
          ))}
        </div>
        {filters.types !== 'photo' && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[10px] font-semibold text-gray-400 uppercase w-16">Duration</span>
            {durationChips.map(c => (
              <button key={c.key} onClick={() => setFilters({ ...filters, duration: c.key })} className={chipClass(filters.duration === c.key)}>
                {c.label}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[10px] font-semibold text-gray-400 uppercase w-16">Mood</span>
          {moodChips.map(c => (
            <button key={c.key} onClick={() => setFilters({ ...filters, mood: c.key })} className={chipClass(filters.mood === c.key)}>
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Source breakdown */}
      {totalSourceCount > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {Object.entries(bySource).filter(([, n]) => n > 0).map(([src, n]) => (
            <span
              key={src}
              className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-[#6B5CE7]/10 text-[#6B5CE7]"
            >
              {SOURCE_LABELS[src] || src} {n}
            </span>
          ))}
        </div>
      )}

      {/* Error banner */}
      {errors.length > 0 && (
        <div className="mb-3 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
          <div className="text-[10px] font-semibold text-amber-700 uppercase mb-1">Partial results — some sources failed</div>
          <div className="flex flex-wrap gap-1.5">
            {errors.map((e, i) => (
              <span key={i} className="text-[10px] text-amber-700">
                <strong className="capitalize">{SOURCE_LABELS[e.source] || e.source}:</strong> {e.message}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Results / empty / loading */}
      {!query.trim() ? (
        <div className="py-12 text-center">
          <div className="inline-flex mb-3">
            <FeaturedIcon icon={SearchMd} color="brand" theme="light" size="lg" />
          </div>
          <div className="text-sm font-semibold text-gray-700 mb-1">Search stock media</div>
          <div className="text-xs text-gray-400 mb-4">Pick a starting point or type a query above</div>
          <div className="flex flex-wrap justify-center gap-2">
            {STOCK_SUGGESTIONS.map(s => (
              <button
                key={s}
                onClick={() => setQuery(s)}
                className="text-[11px] px-3 py-1.5 rounded-full font-medium border border-gray-200 bg-white text-gray-600 hover:border-[#5DCAA5] hover:text-[#0F8A8A] transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      ) : loading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div
              key={i}
              className="bg-gray-100 rounded-xl overflow-hidden"
              style={{ aspectRatio: '16/9', animation: 'pulse 1.4s ease-in-out infinite' }}
            />
          ))}
        </div>
      ) : results.length === 0 ? (
        <div className="py-12 text-center text-xs text-gray-400">
          No results for "<span className="text-gray-600 font-semibold">{query}</span>". Try a different query or filters.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-3">
          {results.map(asset => (
            <StockCard
              key={asset.id}
              asset={asset}
              adding={adding === asset.id}
              onAdd={onAdd}
            />
          ))}
        </div>
      )}
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────

export default function VideoPage() {
  const [filter, setFilter] = useState<'all' | 'free' | 'basic' | 'premium'>('all');
  const [pipelineFilter, setPipelineFilter] = useState<string>('all');
  const [selectedTemplate, setSelectedTemplate] = useState<VideoTemplate | null>(null);
  const [customPrompt, setCustomPrompt] = useState('');
  const [copied, setCopied] = useState<string | null>(null);

  // Generation flow state
  const [genState, setGenState] = useState<'idle' | 'generating' | 'done' | 'error'>('idle');
  const [genStep, setGenStep] = useState(0);
  const [composition, setComposition] = useState<VideoComposition | null>(null);
  const [genError, setGenError] = useState<string | null>(null);
  const [activeResultTab, setActiveResultTab] = useState<'player' | 'scenes' | 'script'>('player');
  const genTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Page tab: 'generate' | 'library' | 'stock'
  const [pageTab, setPageTab] = useState<'generate' | 'library' | 'stock'>('generate');

  // ── Stock media search state ────────────────────────────────
  const [stockQuery, setStockQuery] = useState('');
  const [stockResults, setStockResults] = useState<StockAsset[]>([]);
  const [stockLoading, setStockLoading] = useState(false);
  const [stockFilters, setStockFilters] = useState<{
    types: 'all' | 'video' | 'photo';
    aspect: 'any' | '16:9' | '9:16' | '1:1' | '4:5';
    duration: 'any' | 'short' | 'medium' | 'long';
    mood: 'any' | 'dark' | 'tech' | 'nature' | 'corporate' | 'cinematic';
  }>({ types: 'all', aspect: 'any', duration: 'any', mood: 'any' });
  const [stockErrors, setStockErrors] = useState<Array<{ source: string; message: string }>>([]);
  const [stockBySource, setStockBySource] = useState<Record<string, number>>({});
  const [stockAdding, setStockAdding] = useState<string | null>(null);
  const stockDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Save state
  const [savedVideos, setSavedVideos] = useState<SavedVideo[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Media browser state
  const [showMediaBrowser, setShowMediaBrowser] = useState(false);
  const [mediaBrowserQuery, setMediaBrowserQuery] = useState('');

  // Playing saved video
  const [playingVideo, setPlayingVideo] = useState<SavedVideo | null>(null);

  // Load saved videos from Cloudflare on mount (user list + public list)
  useEffect(() => {
    async function loadVideos() {
      try {
        // Try user-specific first, then merge public
        const [userVids, publicVids] = await Promise.all([
          cfList('anonymous'),
          fetch(`${MEDIA_WORKER}/list?type=video&public=true`).then(r => r.json()).then(d =>
            (d.items || []).map((item: any) => ({ id: item.id, title: item.title, createdAt: item.createdAt, scenes: item.scenes, duration: item.duration, composition: null as any }))
          ),
        ]);
        // Merge and deduplicate
        const seen = new Set<string>();
        const all = [...userVids, ...publicVids].filter(v => { if (seen.has(v.id)) return false; seen.add(v.id); return true; });
        setSavedVideos(all);
      } catch { /* ignore */ }
    }
    loadVideos();
  }, []);

  const filtered = TEMPLATES.filter(t => {
    if (filter !== 'all' && t.tier !== filter) return false;
    if (pipelineFilter !== 'all' && t.pipeline !== pipelineFilter) return false;
    return true;
  });

  const copyPrompt = (t: VideoTemplate) => {
    navigator.clipboard.writeText(t.prompt);
    setCopied(t.id);
    setTimeout(() => setCopied(null), 2000);
  };

  // ── Save composition to Cloudflare ─────────────────────────
  const handleSave = useCallback(async () => {
    if (!composition) return;
    setSaving(true);
    try {
      const id = await cfSave({ title: composition.title, composition });
      const entry: SavedVideo = {
        id,
        title: composition.title,
        composition,
        createdAt: new Date().toISOString(),
        scenes: composition.scenes?.length,
        duration: composition.totalDuration,
      };
      setSavedVideos(prev => [entry, ...prev.filter(v => v.id !== id)]);
      setToast('Video saved to Cloudflare!');
    } catch {
      setToast('Save failed — try again');
    } finally {
      setSaving(false);
    }
  }, [composition]);

  // ── Delete saved video from Cloudflare ─────────────────────
  async function handleDelete(id: string) {
    await cfDelete(id);
    setSavedVideos(prev => prev.filter(v => v.id !== id));
    if (playingVideo?.id === id) setPlayingVideo(null);
  }

  // ── Share — generate short link via API ──────────────────
  async function handleShare(video: SavedVideo) {
    try {
      // First try to get a short link
      const res = await fetch('/api/video/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId: video.id, title: video.title }),
      });

      if (res.ok) {
        const data = await res.json();
        const url = data.shortUrl ?? `${window.location.origin}/s/video/${video.id}`;
        await navigator.clipboard.writeText(url);
        setToast('Short link copied! ' + url.replace('https://', ''));
      } else {
        // Fallback to direct viewer URL
        const url = `${window.location.origin}/s/video/${video.id}`;
        await navigator.clipboard.writeText(url);
        setToast('Link copied!');
      }
    } catch {
      // Last resort fallback
      try {
        const url = `${window.location.origin}/s/video/${video.id}`;
        await navigator.clipboard.writeText(url);
        setToast('Link copied!');
      } catch {
        setToast('Could not copy link');
      }
    }
  }

  // ── Generation flow ─────────────────────────────────────────

  async function handleGenerate() {
    const prompt = customPrompt.trim();
    if (!prompt) return;

    genTimersRef.current.forEach(clearTimeout);
    setGenState('generating');
    setGenStep(0);
    setComposition(null);
    setGenError(null);
    setPlayingVideo(null);
    setPageTab('generate');

    GEN_STEPS.forEach((step, i) => {
      const t = setTimeout(() => setGenStep(i), step.delay);
      genTimersRef.current.push(t);
    });

    try {
      // Get auth token for AI-powered generation
      const { data: { session } } = await supabase.auth.getSession();
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (session?.access_token) headers['Authorization'] = `Bearer ${session.access_token}`;

      const res = await fetch('/api/video/generate', {
        method: 'POST',
        headers,
        body: JSON.stringify({ prompt, pipeline: 'animated-explainer' }),
      });

      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error ?? 'Generation failed');
      }

      const totalStepTime = GEN_STEPS.reduce((a, s) => a + s.duration, 0);
      const waited = performance.now();
      const remaining = totalStepTime - waited;
      if (remaining > 0) await new Promise((r) => setTimeout(r, remaining));

      setComposition(data.composition as VideoComposition);
      setGenState('done');
      setActiveResultTab('player');
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setGenError(msg);
      setGenState('error');
    }
  }

  function handleReset() {
    genTimersRef.current.forEach(clearTimeout);
    setGenState('idle');
    setGenStep(0);
    setComposition(null);
    setGenError(null);
    setPlayingVideo(null);
  }

  function downloadScript() {
    if (!composition) return;
    const blob = new Blob([
      `# ${composition.title}\n\n## Narration Script\n\n${composition.narrationScript}\n\n---\n\n## Scenes (${composition.scenes.length})\n\n` +
      composition.scenes.map((s, i) =>
        `### Scene ${i + 1}: ${s.type} (${s.duration}s)\n${s.content.heading ? `**${s.content.heading}**\n` : ''}${s.content.subheading ?? ''}`
      ).join('\n\n')
    ], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'boss-video-script.md'; a.click();
    URL.revokeObjectURL(url);
  }

  // Derive media browser search keyword from prompt
  function openMediaBrowser() {
    const words = customPrompt.trim().split(/\s+/).slice(0, 3).join(' ');
    setMediaBrowserQuery(words);
    setShowMediaBrowser(true);
  }

  // The active composition to show in the player (either freshly generated or replaying saved)
  const activeComposition = playingVideo ? playingVideo.composition : composition;
  const isReplayingSaved = !!playingVideo;

  // ── Stock media search ─────────────────────────────────────
  const searchStock = useCallback(async () => {
    if (!stockQuery.trim()) return;
    setStockLoading(true);
    setStockErrors([]);
    try {
      const params = new URLSearchParams({ q: stockQuery, limit: '40' });
      if (stockFilters.types !== 'all') params.set('types', stockFilters.types);
      if (stockFilters.aspect !== 'any') params.set('aspect', stockFilters.aspect);
      if (stockFilters.mood !== 'any') params.set('mood', stockFilters.mood);
      if (stockFilters.duration === 'short') params.set('max_dur', '10');
      if (stockFilters.duration === 'medium') { params.set('min_dur', '10'); params.set('max_dur', '30'); }
      if (stockFilters.duration === 'long') params.set('min_dur', '30');
      const res = await fetch(`/api/media/stock/search?${params.toString()}`);
      const data = await res.json();
      setStockResults(data.assets || []);
      setStockErrors(data.errors || []);
      setStockBySource(data.bySource || {});
    } catch (err) {
      setStockErrors([{ source: 'client', message: (err as Error).message }]);
      setStockResults([]);
    }
    setStockLoading(false);
  }, [stockQuery, stockFilters]);

  // Debounced auto-search on query or filter change
  useEffect(() => {
    if (stockDebounceRef.current) clearTimeout(stockDebounceRef.current);
    if (!stockQuery.trim()) {
      setStockResults([]);
      setStockBySource({});
      setStockErrors([]);
      return;
    }
    stockDebounceRef.current = setTimeout(() => { searchStock(); }, 350);
    return () => { if (stockDebounceRef.current) clearTimeout(stockDebounceRef.current); };
  }, [stockQuery, stockFilters, searchStock]);

  // ── Add stock asset to composition ─────────────────────────
  const addStockToComposition = useCallback(async (asset: StockAsset) => {
    setStockAdding(asset.id);
    try {
      let url = asset.downloadUrl;
      try {
        const res = await fetch('/api/media/stock/cache', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ asset }),
        });
        if (res.ok) {
          const cached = await res.json();
          if (cached.r2Url) url = cached.r2Url;
        }
      } catch {
        // fall through — use asset.downloadUrl
      }

      const mediaType: 'image' | 'video' = asset.type === 'video' ? 'video' : 'image';
      const attribution = asset.attribution?.name || asset.source;
      const newScene: VideoScene = {
        id: Math.random().toString(36).slice(2, 9),
        type: mediaType === 'video' ? 'video-clip' : 'image',
        duration: Math.min(Math.max(asset.durationSec || 5, 3), 15),
        content: {
          heading: asset.title,
          mediaKeyword: stockQuery || asset.tags?.[0],
        },
        animation: 'fadeIn',
        mediaUrl: url,
        mediaType,
        mediaAttribution: attribution,
        mediaSource: (asset.source === 'pexels' || asset.source === 'pixabay') ? asset.source : undefined,
      };

      if (composition) {
        const updatedScenes = [...composition.scenes, newScene];
        setComposition({
          ...composition,
          scenes: updatedScenes,
          totalDuration: updatedScenes.reduce((sum, s) => sum + s.duration, 0),
        });
        setToast(`Added ${asset.type} to composition`);
      } else {
        // No active composition — create a minimal one-scene composition
        const minimal: VideoComposition = {
          title: asset.title || 'Stock Composition',
          scenes: [newScene],
          totalDuration: newScene.duration,
          narrationScript: '',
          style: {
            primaryColor: '#6B5CE7',
            secondaryColor: '#5DCAA5',
            fontFamily: 'DM Sans, sans-serif',
            theme: 'light',
          },
        };
        setComposition(minimal);
        setGenState('done');
        setActiveResultTab('player');
        setPageTab('generate');
        setToast('Created new composition from stock clip');
      }
    } catch (err) {
      alert('Failed to add clip: ' + (err as Error).message);
    } finally {
      setStockAdding(null);
    }
  }, [composition, stockQuery]);

  // ── Render ─────────────────────────────────────────────────

  return (
    <div className="h-full overflow-auto">
      {toast && <Toast msg={toast} onDone={() => setToast(null)} />}

      {/* Media Browser Modal */}
      {showMediaBrowser && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4"
          style={{ background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(4px)' }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowMediaBrowser(false); }}
        >
          <div style={{ width: '100%', maxWidth: 560 }}>
            <MediaBrowser
              initialQuery={mediaBrowserQuery}
              onClose={() => setShowMediaBrowser(false)}
              onSelect={(item) => {
                // Append media reference to the prompt as context
                const ref = `[Stock ${item.type}: ${item.url} | by ${item.attribution} on ${item.source}]`;
                setCustomPrompt((p) => p ? `${p}\n${ref}` : ref);
                setShowMediaBrowser(false);
                setToast(`${item.type === 'image' ? 'Image' : 'Video'} added to prompt`);
              }}
            />
          </div>
        </div>
      )}

      <div className="max-w-screen-xl mx-auto px-6 py-6">

        {/* Header */}
        <div className="text-center mb-8" style={{ animation: 'fadeUp 0.4s var(--ease-out)' }}>
          <div className="inline-flex justify-center mb-3">
            <Badge color="purple" size="sm">
              <VideoRecorder className="size-3 mr-1" />
              Powered by OpenMontage
            </Badge>
          </div>
          <h1 className="text-2xl font-bold tracking-tight mb-2">
            BOSS <span className="text-[#6B5CE7]">Videos</span>
          </h1>
          <p className="text-sm text-gray-500 max-w-lg mx-auto">
            AI video production studio. 11 pipelines, 49 tools, 400+ skills. Create explainers, animations, trailers, demos, and more — starting at $0.
          </p>
        </div>

        {/* Page tab bar */}
        <div className="flex gap-1 mb-6 bg-gray-50 p-1 rounded-xl w-fit">
          {([
            { key: 'generate', label: '✦ Generate', icon: null as any },
            { key: 'stock', label: 'Stock', icon: Film01 },
            { key: 'library', label: `📁 My Videos${savedVideos.length > 0 ? ` (${savedVideos.length})` : ''}`, icon: null as any },
          ] as const).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              onClick={() => { setPageTab(key); setPlayingVideo(null); }}
              className="text-xs px-4 py-1.5 rounded-lg font-semibold transition-all inline-flex items-center gap-1.5"
              style={{
                background: pageTab === key ? '#6B5CE7' : 'transparent',
                color: pageTab === key ? '#fff' : '#888',
              }}
            >
              {Icon && <Icon className="size-3.5" />}
              {label}
            </button>
          ))}
        </div>

        {/* ══ GENERATE TAB ══════════════════════════════════════ */}
        {pageTab === 'generate' && (
          <>
            {/* ── Generation area ────────────────────────────── */}
            <div className="mb-6" style={{ animation: 'fadeUp 0.4s var(--ease-out) 0.05s both' }}>
              <div className="bg-white border border-gray-200 rounded-xl p-4">
                <div className="text-xs font-semibold text-gray-400 uppercase mb-2">Describe Your Video</div>
                <Textarea
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="Describe the video you want to create... e.g., 'Make a 60-second explainer about how our ERP system saves manufacturing companies 30% on inventory costs'"
                  rows={3}
                  disabled={genState === 'generating'}
                />
                <div className="flex items-center justify-between mt-2 gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <div className="text-[10px] text-gray-400">Free videos use Piper TTS + stock media + Remotion. No API keys needed.</div>
                    <Button
                      onClick={openMediaBrowser}
                      color="secondary"
                      size="xs"
                    >
                      Browse Media
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    {genState === 'done' && (
                      <>
                        <Button
                          size="sm"
                          color="secondary"
                          iconLeading={Download01}
                          onClick={handleSave}
                          isDisabled={saving}
                          isLoading={saving}
                        >
                          Save
                        </Button>
                        <Button size="sm" color="tertiary" onClick={handleReset}>New Video</Button>
                      </>
                    )}
                    <Button
                      size="sm"
                      iconLeading={Wand01}
                      onClick={handleGenerate}
                      isDisabled={!customPrompt.trim() || genState === 'generating'}
                      isLoading={genState === 'generating'}
                      className="bg-[#6B5CE7] hover:bg-[#5B4CD7] text-white"
                    >
                      {genState === 'generating' ? 'Generating…' : genState === 'done' ? 'Regenerate' : 'Generate Video'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>

            {/* ── Progress steps ─────────────────────────────── */}
            {genState === 'generating' && (
              <div className="mb-6 bg-white border border-[#6B5CE7]/20 rounded-xl p-5" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
                <div className="text-xs font-semibold text-[#6B5CE7] mb-4">Generating your video preview…</div>
                <div className="space-y-3">
                  {GEN_STEPS.map((step, i) => (
                    <div key={i} className="flex items-center gap-3">
                      <div className="w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 text-[10px] font-bold"
                        style={{
                          background: i < genStep ? '#6B5CE7' : i === genStep ? '#6B5CE720' : '#f3f4f6',
                          color: i < genStep ? '#fff' : i === genStep ? '#6B5CE7' : '#ccc',
                          border: i === genStep ? '2px solid #6B5CE7' : 'none',
                          transition: 'all 0.3s ease',
                        }}>
                        {i < genStep ? '✓' : i + 1}
                      </div>
                      <span className="text-sm" style={{ color: i <= genStep ? '#1a1a1a' : '#bbb', transition: 'color 0.3s ease' }}>
                        {step.label}
                      </span>
                      {i === genStep && (
                        <span className="ml-auto">
                          <span className="inline-flex gap-0.5">
                            {[0, 1, 2].map(d => (
                              <span key={d} className="w-1 h-1 rounded-full bg-[#6B5CE7]"
                                style={{ animation: `spin-slow 1s ${d * 0.2}s ease-in-out infinite` }} />
                            ))}
                          </span>
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ── Error state ────────────────────────────────── */}
            {genState === 'error' && (
              <div className="mb-6 bg-red-50 border border-red-200 rounded-xl p-4 text-sm text-red-700" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
                <strong>Generation failed:</strong> {genError}
                <button onClick={handleReset} className="ml-3 underline text-red-500 hover:text-red-700">Try again</button>
              </div>
            )}

            {/* ── Result: Video Player + Tabs ─────────────────── */}
            {(genState === 'done' && activeComposition) && (
              <div className="mb-8" style={{ animation: 'fadeUp 0.4s var(--ease-out)' }}>
                {/* Result header */}
                <div className="flex items-center justify-between mb-4">
                  <div>
                    {isReplayingSaved && (
                      <div className="text-[10px] text-gray-400 mb-0.5">Replaying saved video</div>
                    )}
                    <div className="text-sm font-bold">{activeComposition.title}</div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      {activeComposition.scenes.length} scenes · {fmtTime(activeComposition.totalDuration)} total
                    </div>
                  </div>
                  <div className="flex gap-2 flex-wrap justify-end">
                    {!isReplayingSaved && (
                      <Button
                        onClick={handleSave}
                        isDisabled={saving}
                        isLoading={saving}
                        color="secondary"
                        size="xs"
                      >
                        Save
                      </Button>
                    )}
                    <Button onClick={downloadScript} color="secondary" size="xs" iconLeading={Download01}>
                      Download Script
                    </Button>
                    <a href="https://cintrico.com" target="_blank" rel="noopener"
                      className="text-xs px-3 py-1.5 bg-[#6B5CE7] text-white rounded-lg font-semibold hover:bg-[#5B4CD7] transition-colors">
                      Export MP4 →
                    </a>
                  </div>
                </div>

                {/* Tab bar */}
                <div className="flex gap-1 mb-4 bg-gray-50 p-1 rounded-xl w-fit">
                  {(['player', 'scenes', 'script', 'split'] as const).map(tab => (
                    <button key={tab} onClick={() => setActiveResultTab(tab as any)}
                      className="text-xs px-4 py-1.5 rounded-lg font-semibold transition-all capitalize"
                      style={{
                        background: activeResultTab === tab ? '#6B5CE7' : 'transparent',
                        color: activeResultTab === tab ? '#fff' : '#888',
                      }}>
                      {tab === 'player' ? '▶ Preview' : tab === 'scenes' ? '🎞 Scenes' : tab === 'script' ? '📄 Script' : '⊡ Split'}
                    </button>
                  ))}
                </div>

                {/* Player tab */}
                {activeResultTab === 'player' && (
                  <div>
                    <VideoPlayer composition={activeComposition} autoPlay={false} />
                    {/* Upgrade CTA */}
                    <div className="mt-4 bg-gradient-to-r from-[#6B5CE7]/5 to-[#5DCAA5]/5 border border-[#6B5CE7]/15 rounded-xl p-4 flex items-center gap-4">
                      <div className="text-2xl">🎬</div>
                      <div className="flex-1">
                        <div className="text-sm font-bold">Upgrade for MP4 Export with AI-Generated Visuals</div>
                        <div className="text-xs text-gray-400 mt-0.5">Cintrico Video Studio renders real MP4s with AI images, voice narration, and music.</div>
                      </div>
                      <a href="https://cintrico.com" target="_blank" rel="noopener"
                        className="text-xs font-bold text-white bg-[#6B5CE7] px-4 py-2 rounded-lg hover:bg-[#5B4CD7] transition-colors whitespace-nowrap">
                        Try Cintrico →
                      </a>
                    </div>
                  </div>
                )}

                {/* Scenes tab */}
                {activeResultTab === 'scenes' && (
                  <div className="space-y-3">
                    {activeComposition.scenes.map((scene, i) => (
                      <div key={scene.id} className="bg-white border border-gray-200 rounded-xl p-4" style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.04}s both` }}>
                        <div className="flex items-center gap-3 mb-2">
                          <div className="w-7 h-7 rounded-lg flex items-center justify-center text-sm"
                            style={{ background: `${activeComposition.style.primaryColor}18`, color: activeComposition.style.primaryColor, fontWeight: 700, fontSize: 12 }}>
                            {i + 1}
                          </div>
                          <div>
                            <div className="text-xs font-bold capitalize">{scene.type.replace('-', ' ')}</div>
                            <div className="text-[10px] text-gray-400">{scene.duration}s · {scene.animation}</div>
                          </div>
                          {scene.mediaUrl && (
                            <div className="ml-auto text-[9px] px-1.5 py-0.5 rounded font-semibold"
                              style={{ background: `${activeComposition.style.primaryColor}15`, color: activeComposition.style.primaryColor }}>
                              {scene.mediaType === 'video' ? '🎥 video bg' : '🖼 image bg'}
                            </div>
                          )}
                        </div>
                        {scene.content.heading && (
                          <div className="text-sm font-semibold text-gray-800 mb-1">{scene.content.heading}</div>
                        )}
                        {scene.content.subheading && (
                          <div className="text-xs text-gray-500">{scene.content.subheading}</div>
                        )}
                        {scene.content.stats && (
                          <div className="flex flex-wrap gap-2 mt-2">
                            {scene.content.stats.map((s, j) => (
                              <span key={j} className="text-[10px] px-2 py-1 rounded-lg font-semibold"
                                style={{ background: `${activeComposition.style.primaryColor}15`, color: activeComposition.style.primaryColor }}>
                                {s.label}: {s.value}
                              </span>
                            ))}
                          </div>
                        )}
                        {scene.content.chartData && (
                          <div className="text-[10px] text-gray-400 mt-2">
                            Chart data: {scene.content.chartData.map((p) => `${p.label}=${p.value}`).join(', ')}
                          </div>
                        )}
                        {scene.content.bulletPoints && (
                          <ul className="mt-2 space-y-1">
                            {scene.content.bulletPoints.map((b, j) => (
                              <li key={j} className="text-xs text-gray-600 flex gap-2">
                                <span style={{ color: activeComposition.style.primaryColor }}>›</span>{b}
                              </li>
                            ))}
                          </ul>
                        )}
                        {scene.mediaAttribution && (
                          <div className="text-[9px] text-gray-400 mt-2">
                            Media: {scene.mediaAttribution} · {scene.mediaSource}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Script tab */}
                {activeResultTab === 'script' && (
                  <div className="bg-white border border-gray-200 rounded-xl p-5" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
                    <div className="flex items-center justify-between mb-3">
                      <div className="text-xs font-semibold text-gray-400 uppercase">Narration Script</div>
                      <Button onClick={downloadScript} color="secondary" size="xs" iconLeading={Download01}>
                        Download .md
                      </Button>
                    </div>
                    <p className="text-sm text-gray-700 leading-relaxed font-mono bg-gray-50 rounded-lg p-4 whitespace-pre-wrap">
                      {activeComposition.narrationScript}
                    </p>
                    <div className="mt-4 pt-3 border-t border-gray-100">
                      <div className="text-xs text-gray-400">
                        Enable voice narration in the player (speaker icon) to hear this read aloud using Web Speech API.
                      </div>
                    </div>
                  </div>
                )}

                {/* Split tab — player left, scenes right */}
                {(activeResultTab as string) === 'split' && (
                  <div className="flex gap-4" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
                    <div className="flex-1 min-w-0">
                      <VideoPlayer composition={activeComposition} autoPlay={false} />
                    </div>
                    <div className="w-80 shrink-0 overflow-auto max-h-[600px] space-y-2">
                      <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Scene List ({activeComposition.scenes.length})</div>
                      {activeComposition.scenes.map((scene, i) => (
                        <div key={scene.id} className="bg-white border border-gray-200 rounded-lg p-3">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="w-5 h-5 rounded flex items-center justify-center text-[10px] font-bold shrink-0"
                              style={{ background: `${activeComposition.style.primaryColor}18`, color: activeComposition.style.primaryColor }}>
                              {i + 1}
                            </span>
                            <span className="text-[11px] font-semibold capitalize text-gray-700">{scene.type.replace('-', ' ')}</span>
                            <span className="text-[10px] text-gray-400 ml-auto">{scene.duration}s</span>
                          </div>
                          {scene.content.heading && <div className="text-xs text-gray-600 truncate">{scene.content.heading}</div>}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ── Only show gallery when not in result state ── */}
            {genState !== 'done' && (
              <>
                {/* Filters */}
                <div className="flex flex-wrap gap-2 mb-4" style={{ animation: 'fadeUp 0.4s var(--ease-out) 0.1s both' }}>
                  {(['all', 'free', 'basic', 'premium'] as const).map(tier => (
                    <button key={tier} onClick={() => setFilter(tier)}
                      className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
                        filter === tier ? 'bg-[#6B5CE7] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                      }`}>
                      {tier === 'all' ? 'All' : tier === 'free' ? 'Free ($0)' : tier === 'basic' ? 'Basic ($0.15-1)' : 'Premium ($1-3)'}
                    </button>
                  ))}
                  <div className="w-px h-6 bg-gray-200 self-center mx-1" />
                  <button onClick={() => setPipelineFilter('all')}
                    className={`text-xs px-3 py-1.5 rounded-full font-medium transition-colors ${
                      pipelineFilter === 'all' ? 'bg-[#0F8A8A] text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
                    }`}>All Pipelines</button>
                  {Object.entries(PIPELINE_INFO).slice(0, 6).map(([key, info]) => (
                    <button key={key} onClick={() => setPipelineFilter(pipelineFilter === key ? 'all' : key)}
                      className={`text-xs px-2.5 py-1.5 rounded-full font-medium transition-colors ${
                        pipelineFilter === key ? 'text-white' : 'bg-gray-50 text-gray-500 hover:bg-gray-100'
                      }`}
                      style={pipelineFilter === key ? { background: info.color } : undefined}>
                      {info.icon} {key.replace(/-/g, ' ')}
                    </button>
                  ))}
                </div>

                {/* Stats */}
                <div className="flex gap-4 mb-4 text-xs text-gray-400">
                  <span>{filtered.length} templates</span>
                  <span>11 pipelines</span>
                  <span>49 AI tools</span>
                  <span>13 video providers</span>
                </div>

                {/* Template Grid */}
                <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3 mb-8">
                  {filtered.map((t, i) => {
                    const pipe = PIPELINE_INFO[t.pipeline] || { icon: '🎬', color: '#666' };
                    return (
                      <div key={t.id}
                        className="bg-white border border-gray-200 rounded-xl p-4 hover-lift hover:border-[#6B5CE7]/30 cursor-pointer transition-all"
                        style={{ animation: `fadeUp 0.3s var(--ease-out) ${i * 0.03}s both` }}
                        onClick={() => setSelectedTemplate(selectedTemplate?.id === t.id ? null : t)}>
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-lg">{pipe.icon}</span>
                            <div>
                              <div className="text-sm font-semibold">{t.title}</div>
                              {t.audience && <div className="text-[10px] text-gray-400">{t.audience}</div>}
                            </div>
                          </div>
                          <div className="flex gap-1 shrink-0">
                            <Badge
                              color={t.tier === 'free' ? 'success' : t.tier === 'basic' ? 'warning' : 'purple'}
                              size="sm"
                            >
                              {t.cost}
                            </Badge>
                            <Badge color="gray" size="sm">{t.duration}</Badge>
                          </div>
                        </div>
                        <p className="text-xs text-gray-500 leading-relaxed line-clamp-2 mb-2">{t.prompt}</p>
                        <div className="flex items-center justify-between">
                          <div className="flex gap-1">
                            {t.tags.slice(0, 3).map(tag => (
                              <span key={tag} className="text-[9px] px-1.5 py-0.5 rounded bg-gray-50 text-gray-400">{tag}</span>
                            ))}
                          </div>
                          <div className="flex gap-1">
                            <Button
                              size="xs"
                              color="secondary"
                              onClick={(e: React.MouseEvent) => { e.stopPropagation(); copyPrompt(t); }}
                            >
                              {copied === t.id ? 'Copied' : 'Copy'}
                            </Button>
                            <Button
                              size="xs"
                              color="tertiary"
                              onClick={(e: React.MouseEvent) => { e.stopPropagation(); setCustomPrompt(t.prompt); }}
                            >
                              Use →
                            </Button>
                          </div>
                        </div>

                        {/* Expanded detail */}
                        {selectedTemplate?.id === t.id && (
                          <div className="mt-3 pt-3 border-t border-gray-100" style={{ animation: 'fadeUp 0.2s var(--ease-out)' }}>
                            <div className="bg-gray-50 rounded-lg p-3 mb-2">
                              <div className="text-[10px] font-semibold text-gray-400 uppercase mb-1">Full Prompt</div>
                              <p className="text-xs text-gray-700 leading-relaxed">{t.prompt}</p>
                            </div>
                            <div className="flex items-center justify-between">
                              <div className="flex gap-3 text-[10px] text-gray-400">
                                <span>Pipeline: <strong className="text-gray-600">{t.pipeline}</strong></span>
                                <span>Time: <strong className="text-gray-600">{t.time}</strong></span>
                                <span>Cost: <strong className="text-gray-600">{t.cost}</strong></span>
                              </div>
                              <Button
                                size="xs"
                                iconLeading={Wand01}
                                onClick={(e: React.MouseEvent) => { e.stopPropagation(); setCustomPrompt(t.prompt); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
                                className="bg-[#6B5CE7] hover:bg-[#5B4CD7] text-white"
                              >
                                Generate →
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Pipelines Overview */}
                <div className="mb-8" style={{ animation: 'fadeUp 0.4s var(--ease-out) 0.2s both' }}>
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">11 Production Pipelines</div>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {Object.entries(PIPELINE_INFO).map(([key, info]) => (
                      <button key={key} onClick={() => setPipelineFilter(pipelineFilter === key ? 'all' : key)}
                        className={`text-left px-3 py-2.5 rounded-lg border transition-colors ${
                          pipelineFilter === key ? 'border-[#6B5CE7] bg-[#6B5CE7]/5' : 'border-gray-200 bg-white hover:border-gray-300'
                        }`}>
                        <div className="text-lg mb-1">{info.icon}</div>
                        <div className="text-xs font-semibold capitalize">{key.replace(/-/g, ' ')}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Capabilities */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8" style={{ animation: 'fadeUp 0.4s var(--ease-out) 0.25s both' }}>
                  {[
                    { icon: '🎥', label: '13 Video Providers', desc: 'Kling, Runway, Veo 3, HeyGen...' },
                    { icon: '🎨', label: '5 Image Generators', desc: 'FLUX, DALL-E, Imagen, Recraft' },
                    { icon: '🎤', label: '6 Voice/Audio', desc: 'Piper (free), ElevenLabs, Suno' },
                    { icon: '📦', label: 'Stock Media', desc: 'Pexels + Pixabay (free)' },
                  ].map(cap => (
                    <div key={cap.label} className="bg-white border border-gray-200 rounded-xl p-3 text-center">
                      <div className="text-xl mb-1">{cap.icon}</div>
                      <div className="text-xs font-semibold">{cap.label}</div>
                      <div className="text-[10px] text-gray-400">{cap.desc}</div>
                    </div>
                  ))}
                </div>

                {/* Enterprise CTA */}
                <div className="bg-gradient-to-r from-[#6B5CE7]/5 to-[#0F8A8A]/5 border border-[#6B5CE7]/10 rounded-xl p-5 text-center mb-6">
                  <div className="text-sm font-semibold mb-1">Need Production-Grade Videos?</div>
                  <div className="text-xs text-gray-500 mb-3">Cintrico Video Studio: all 11 pipelines, 13 video providers, AI avatars, custom branding, team collaboration.</div>
                  <a href="https://cintrico.com" target="_blank" rel="noopener"
                    className="inline-block text-xs font-semibold text-white bg-[#6B5CE7] px-5 py-2 rounded-lg hover:bg-[#5B4CD7] transition-colors">
                    Explore Video Studio →
                  </a>
                </div>
              </>
            )}
          </>
        )}

        {/* ══ STOCK TAB ═════════════════════════════════════════ */}
        {pageTab === 'stock' && (
          <StockPanel
            query={stockQuery}
            setQuery={setStockQuery}
            results={stockResults}
            loading={stockLoading}
            filters={stockFilters}
            setFilters={setStockFilters}
            errors={stockErrors}
            bySource={stockBySource}
            adding={stockAdding}
            onAdd={addStockToComposition}
            hasComposition={!!composition}
          />
        )}

        {/* ══ MY VIDEOS / LIBRARY TAB ═══════════════════════════ */}
        {pageTab === 'library' && (
          <div style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>
            {/* Playing a saved video */}
            {playingVideo && (
              <div className="mb-6">
                <div className="flex items-center gap-3 mb-3">
                  <button
                    onClick={() => setPlayingVideo(null)}
                    className="text-xs px-2.5 py-1 border border-gray-200 rounded-lg text-gray-500 hover:bg-gray-50 transition-colors"
                  >
                    ← Back
                  </button>
                  <div className="text-sm font-bold truncate">{playingVideo.title}</div>
                </div>
                <VideoPlayer composition={playingVideo.composition} autoPlay />
              </div>
            )}

            {!playingVideo && (
              <>
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <div className="text-sm font-bold text-gray-800">My Videos</div>
                    <div className="text-xs text-gray-400 mt-0.5">
                      {savedVideos.length === 0 ? 'No saved videos yet' : `${savedVideos.length} saved video${savedVideos.length !== 1 ? 's' : ''}`}
                    </div>
                  </div>
                  <button
                    onClick={() => setPageTab('generate')}
                    className="text-xs px-3 py-1.5 bg-[#6B5CE7] text-white rounded-lg font-semibold hover:bg-[#5B4CD7] transition-colors"
                  >
                    + New Video
                  </button>
                </div>

                {savedVideos.length === 0 ? (
                  <div className="text-center py-20 bg-white border border-gray-200 rounded-2xl">
                    <div className="text-4xl mb-3">🎬</div>
                    <div className="text-sm font-semibold text-gray-700 mb-1">No saved videos yet</div>
                    <div className="text-xs text-gray-400 mb-4">Generate a video and click Save to add it here.</div>
                    <button
                      onClick={() => setPageTab('generate')}
                      className="text-xs px-4 py-2 bg-[#6B5CE7] text-white rounded-lg font-semibold hover:bg-[#5B4CD7] transition-colors"
                    >
                      Generate Your First Video →
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {savedVideos.map((video) => (
                      <SavedVideoCard
                        key={video.id}
                        video={video}
                        onPlay={async () => {
                          if (video.composition) {
                            setPlayingVideo(video);
                          } else {
                            // Load full composition from Cloudflare
                            const full = await cfGet(video.id);
                            if (full) setPlayingVideo(full);
                          }
                        }}
                        onDelete={() => handleDelete(video.id)}
                        onShare={() => handleShare(video)}
                      />
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        )}

        <p className="text-[10px] text-gray-300 text-center mt-8">BOSS Videos by Cintrico · Powered by OpenMontage (AGPL v3)</p>
      </div>
    </div>
  );
}
