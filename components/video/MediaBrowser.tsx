'use client';

// ─────────────────────────────────────────────────────────────
// BOSS Video · MediaBrowser
// Stock image/video browser (Pexels + Pixabay).
// Props: onSelect(url, type, attribution, source) — called when
//   a thumbnail is clicked. onClose — dismisses the panel.
// ─────────────────────────────────────────────────────────────

import { useState, useEffect, useRef, useCallback } from 'react';

export interface MediaItem {
  url: string;
  thumb: string;
  type: 'image' | 'video';
  attribution: string;
  source: 'pexels' | 'pixabay';
  sourceUrl: string;
  duration?: number; // video only
}

interface MediaBrowserProps {
  onSelect: (item: MediaItem) => void;
  onClose: () => void;
  initialQuery?: string;
}

function Skeleton() {
  return (
    <div className="grid grid-cols-3 gap-2">
      {Array.from({ length: 9 }).map((_, i) => (
        <div
          key={i}
          className="rounded-lg overflow-hidden"
          style={{
            aspectRatio: '16/10',
            background: 'linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%)',
            backgroundSize: '200% 100%',
            animation: `shimmer 1.4s ${i * 0.07}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

function ImageThumb({
  item,
  onSelect,
}: {
  item: MediaItem;
  onSelect: (item: MediaItem) => void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={() => onSelect(item)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative rounded-lg overflow-hidden block w-full text-left group"
      style={{ aspectRatio: '16/10', background: '#f3f4f6' }}
      title={`Photo by ${item.attribution} on ${item.source === 'pexels' ? 'Pexels' : 'Pixabay'}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={item.thumb}
        alt={`Stock by ${item.attribution}`}
        className="w-full h-full object-cover transition-transform duration-300"
        style={{ transform: hovered ? 'scale(1.06)' : 'scale(1)' }}
        loading="lazy"
      />
      {/* Overlay on hover */}
      <div
        className="absolute inset-0 flex flex-col justify-end p-1.5 transition-opacity duration-200"
        style={{
          background: 'linear-gradient(transparent 40%, rgba(0,0,0,0.6))',
          opacity: hovered ? 1 : 0,
        }}
      >
        <div className="text-[8px] text-white truncate">
          {item.attribution} · {item.source}
        </div>
      </div>
      {/* Source badge */}
      <div
        className="absolute top-1 right-1 text-[7px] font-bold px-1 py-0.5 rounded"
        style={{
          background: item.source === 'pexels' ? '#05A081' : '#2EC4B6',
          color: '#fff',
        }}
      >
        {item.source === 'pexels' ? 'P' : 'PB'}
      </div>
    </button>
  );
}

function VideoThumb({
  item,
  onSelect,
}: {
  item: MediaItem;
  onSelect: (item: MediaItem) => void;
}) {
  const [hovered, setHovered] = useState(false);
  return (
    <button
      onClick={() => onSelect(item)}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative rounded-lg overflow-hidden block w-full text-left group"
      style={{ aspectRatio: '16/10', background: '#1a1a2e' }}
      title={`Video by ${item.attribution} on ${item.source === 'pexels' ? 'Pexels' : 'Pixabay'}`}
    >
      {item.thumb ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={item.thumb}
          alt={`Stock video by ${item.attribution}`}
          className="w-full h-full object-cover transition-transform duration-300"
          style={{ transform: hovered ? 'scale(1.06)' : 'scale(1)' }}
          loading="lazy"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-white opacity-30 text-2xl">
          ▶
        </div>
      )}
      {/* Play icon */}
      <div
        className="absolute inset-0 flex items-center justify-center transition-opacity duration-200"
        style={{ opacity: hovered ? 1 : 0.7 }}
      >
        <div
          className="w-8 h-8 rounded-full flex items-center justify-center"
          style={{ background: 'rgba(0,0,0,0.55)' }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="white">
            <path d="M3 2l7 4-7 4z" />
          </svg>
        </div>
      </div>
      {/* Duration badge */}
      {item.duration != null && item.duration > 0 && (
        <div
          className="absolute bottom-1 left-1 text-[8px] font-semibold px-1 py-0.5 rounded"
          style={{ background: 'rgba(0,0,0,0.65)', color: '#fff' }}
        >
          {item.duration}s
        </div>
      )}
      {/* Source badge */}
      <div
        className="absolute top-1 right-1 text-[7px] font-bold px-1 py-0.5 rounded"
        style={{
          background: item.source === 'pexels' ? '#05A081' : '#2EC4B6',
          color: '#fff',
        }}
      >
        {item.source === 'pexels' ? 'P' : 'PB'}
      </div>
    </button>
  );
}

export default function MediaBrowser({ onSelect, onClose, initialQuery = '' }: MediaBrowserProps) {
  const [query, setQuery] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [tab, setTab] = useState<'images' | 'videos'>('images');
  const [images, setImages] = useState<MediaItem[]>([]);
  const [videos, setVideos] = useState<MediaItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const doSearch = useCallback(async (q: string, mediaTab: 'images' | 'videos') => {
    if (!q.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const type = mediaTab === 'videos' ? 'video' : 'image';
      const res = await fetch(
        `/api/video/media?q=${encodeURIComponent(q)}&type=${type}&per_page=12`
      );
      if (!res.ok) throw new Error('Search failed');
      const data = await res.json() as {
        images: Array<{ url: string; thumb: string; photographer: string; source: 'pexels' | 'pixabay'; sourceUrl: string }>;
        videos: Array<{ url: string; thumb: string; duration: number; source: 'pexels' | 'pixabay'; sourceUrl: string }>;
      };

      if (mediaTab === 'images') {
        setImages(
          data.images.map((img) => ({
            url: img.url,
            thumb: img.thumb,
            type: 'image',
            attribution: img.photographer,
            source: img.source,
            sourceUrl: img.sourceUrl,
          }))
        );
      } else {
        setVideos(
          data.videos.map((vid) => ({
            url: vid.url,
            thumb: vid.thumb,
            type: 'video',
            attribution: vid.source === 'pexels' ? 'Pexels' : 'Pixabay',
            source: vid.source,
            sourceUrl: vid.sourceUrl,
            duration: vid.duration,
          }))
        );
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }, []);

  // Auto-search when tab changes
  useEffect(() => {
    if (activeQuery) doSearch(activeQuery, tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // Auto-search on mount if initialQuery set
  useEffect(() => {
    if (initialQuery) {
      doSearch(initialQuery, tab);
    }
    inputRef.current?.focus();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setActiveQuery(query);
    doSearch(query, tab);
  }

  const items = tab === 'images' ? images : videos;

  return (
    <div
      className="bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden flex flex-col"
      style={{ maxHeight: '90vh', width: '100%', maxWidth: 560 }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3 border-b border-gray-100"
        style={{ background: 'linear-gradient(135deg, #6B5CE710, #5DCAA510)' }}
      >
        <div className="flex items-center gap-2">
          <span className="text-base">🖼</span>
          <span className="text-sm font-bold text-gray-800">Browse Stock Media</span>
          <span className="text-[9px] px-1.5 py-0.5 rounded bg-[#6B5CE7]/10 text-[#6B5CE7] font-semibold">
            Pexels + Pixabay
          </span>
        </div>
        <button
          onClick={onClose}
          className="w-6 h-6 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="currentColor">
            <path d="M1 1l8 8M9 1l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>

      {/* Search bar */}
      <form onSubmit={handleSearch} className="flex gap-2 px-4 py-3 border-b border-gray-100">
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search stock media (e.g. 'mountain sunset', 'office team')"
          className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#6B5CE7] transition-colors"
        />
        <button
          type="submit"
          disabled={loading || !query.trim()}
          className="px-4 py-2 bg-[#6B5CE7] text-white text-sm font-semibold rounded-lg hover:bg-[#5B4CD7] transition-colors disabled:opacity-40"
        >
          {loading ? '…' : 'Search'}
        </button>
      </form>

      {/* Tabs */}
      <div className="flex gap-1 px-4 py-2 border-b border-gray-100 bg-gray-50">
        {(['images', 'videos'] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="text-xs px-4 py-1.5 rounded-lg font-semibold capitalize transition-all"
            style={{
              background: tab === t ? '#6B5CE7' : 'transparent',
              color: tab === t ? '#fff' : '#888',
            }}
          >
            {t === 'images' ? '🖼 Images' : '🎬 Videos'}
          </button>
        ))}
        <div className="ml-auto text-[10px] text-gray-400 self-center">
          {items.length > 0 && `${items.length} results`}
        </div>
      </div>

      {/* Grid */}
      <div className="flex-1 overflow-y-auto p-4">
        {loading && <Skeleton />}

        {!loading && error && (
          <div className="text-center py-10 text-sm text-red-500">{error}</div>
        )}

        {!loading && !error && items.length === 0 && !activeQuery && (
          <div className="text-center py-12 text-gray-400">
            <div className="text-3xl mb-2">🔍</div>
            <div className="text-sm font-medium">Search for stock media above</div>
            <div className="text-xs mt-1 text-gray-300">Free via Pexels + Pixabay</div>
          </div>
        )}

        {!loading && !error && items.length === 0 && activeQuery && (
          <div className="text-center py-12 text-gray-400">
            <div className="text-3xl mb-2">😕</div>
            <div className="text-sm font-medium">No results for "{activeQuery}"</div>
            <div className="text-xs mt-1 text-gray-300">Try a different keyword</div>
          </div>
        )}

        {!loading && items.length > 0 && (
          <div className="grid grid-cols-3 gap-2">
            {items.map((item, i) =>
              item.type === 'image' ? (
                <ImageThumb key={i} item={item} onSelect={onSelect} />
              ) : (
                <VideoThumb key={i} item={item} onSelect={onSelect} />
              )
            )}
          </div>
        )}
      </div>

      {/* Attribution footer — required by Pexels + Pixabay TOS */}
      <div className="px-4 py-2 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
        <div className="text-[9px] text-gray-400">
          Media provided by{' '}
          <a href="https://www.pexels.com" target="_blank" rel="noopener" className="underline">
            Pexels
          </a>{' '}
          and{' '}
          <a href="https://pixabay.com" target="_blank" rel="noopener" className="underline">
            Pixabay
          </a>
          . Attribution required.
        </div>
        <div className="text-[9px] text-gray-400">Free · No sign-up</div>
      </div>
    </div>
  );
}
