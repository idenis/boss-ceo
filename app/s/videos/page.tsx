'use client';

import { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui';

const MEDIA_WORKER = 'https://boss-media.cendien.workers.dev';
const PAGE_SIZE = 12;

interface VideoItem {
  id: string;
  title: string;
  createdAt: string;
  scenes?: number;
  duration?: number;
  primaryColor?: string;
  narrationPreview?: string;
}

function fmtDuration(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

function fmtDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString(undefined, {
      month: 'short', day: 'numeric', year: 'numeric',
    });
  } catch { return iso; }
}

function VideoThumbnail({
  title,
  primaryColor,
  scenes,
  duration,
}: {
  title: string;
  primaryColor: string;
  scenes: number;
  duration: number;
}) {
  return (
    <div
      className="relative w-full overflow-hidden group-hover:scale-[1.02] transition-transform duration-300"
      style={{
        aspectRatio: '16/9',
        background: `linear-gradient(135deg, #0a0a0a 0%, #111118 100%)`,
      }}
    >
      {/* Accent overlay */}
      <div
        className="absolute inset-0"
        style={{
          background: `linear-gradient(135deg, ${primaryColor}22 0%, transparent 60%)`,
        }}
      />
      {/* Grid lines */}
      {[1, 2, 3].map(i => (
        <div
          key={i}
          className="absolute top-0 bottom-0"
          style={{ left: `${i * 25}%`, width: 1, background: `${primaryColor}08` }}
        />
      ))}
      {/* Top color bar */}
      <div
        className="absolute top-0 left-0 right-0 h-0.5"
        style={{ background: primaryColor, opacity: 0.8 }}
      />
      {/* Badges */}
      <div className="absolute top-2.5 left-3 flex gap-1.5">
        <span
          className="text-[9px] font-semibold px-2 py-0.5 rounded-full text-white"
          style={{ background: primaryColor }}
        >
          {scenes} scene{scenes !== 1 ? 's' : ''}
        </span>
        <span className="text-[9px] font-semibold px-2 py-0.5 rounded-full text-white bg-white/10">
          {fmtDuration(duration)}
        </span>
      </div>
      {/* Play button */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center"
          style={{
            background: `${primaryColor}22`,
            border: `1.5px solid ${primaryColor}66`,
          }}
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill={primaryColor}>
            <path d="M3 2l9 5-9 5z" />
          </svg>
        </div>
      </div>
      {/* Bottom gradient for title */}
      <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-black/80 to-transparent" />
      <div className="absolute bottom-2 left-3 right-3">
        <div className="text-[11px] font-semibold text-white line-clamp-1 drop-shadow">{title}</div>
      </div>
    </div>
  );
}

function VideoCard({ video }: { video: VideoItem }) {
  const primaryColor = video.primaryColor ?? '#6B5CE7';
  const scenes = video.scenes ?? 0;
  const duration = video.duration ?? 0;

  return (
    <a
      href={`/s/video/${video.id}`}
      className="group block bg-[#111] border border-gray-800 rounded-xl overflow-hidden hover:border-[#6B5CE7]/50 hover:-translate-y-0.5 transition-all duration-200"
    >
      <VideoThumbnail
        title={video.title}
        primaryColor={primaryColor}
        scenes={scenes}
        duration={duration}
      />
      <div className="p-3">
        <div className="text-sm font-semibold text-white truncate mb-0.5">{video.title}</div>
        {video.narrationPreview && (
          <p className="text-[11px] text-gray-500 line-clamp-2 mb-2 leading-relaxed">
            {video.narrationPreview}
          </p>
        )}
        <div className="flex items-center justify-between">
          <span className="text-[10px] text-gray-600">{fmtDate(video.createdAt)}</span>
          <span
            className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
            style={{ color: primaryColor, background: `${primaryColor}15` }}
          >
            Watch →
          </span>
        </div>
      </div>
    </a>
  );
}

export default function VideoGalleryPage() {
  const [videos, setVideos] = useState<VideoItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`${MEDIA_WORKER}/list?type=video&public=true&limit=100`);
        if (!res.ok) throw new Error('Failed to load videos');
        const data = await res.json();

        const items: VideoItem[] = (data.items || []).map((item: any) => ({
          id: item.id,
          title: item.title ?? 'Untitled Video',
          createdAt: item.createdAt ?? new Date().toISOString(),
          scenes: item.scenes ?? item.data?.composition?.scenes?.length ?? 0,
          duration: item.duration ?? item.data?.composition?.totalDuration ?? 0,
          primaryColor: item.data?.composition?.style?.primaryColor ?? '#6B5CE7',
          narrationPreview: item.data?.composition?.narrationScript
            ? item.data.composition.narrationScript.slice(0, 100) + '…'
            : undefined,
        }));

        setVideos(items);
      } catch (e: any) {
        setError(e.message ?? 'Failed to load videos');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const totalPages = Math.ceil(videos.length / PAGE_SIZE);
  const pageVideos = videos.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="min-h-screen bg-[#0a0a0a]">
      {/* Header */}
      <header className="border-b border-gray-800 bg-[#111]">
        <div className="max-w-screen-xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <a href="https://boss.ceo" className="flex items-center gap-1.5">
              <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-5" />
            </a>
            <div className="w-px h-4 bg-gray-700" />
            <span className="text-xs font-bold tracking-tight text-white">
              BOSS<span className="text-[#6B5CE7]"> Videos</span>
            </span>
            <span className="text-gray-600 text-xs">/</span>
            <span className="text-xs text-gray-400">Public Gallery</span>
          </div>
          <Button size="xs" color="primary" href="/video" className="bg-[#6B5CE7] hover:bg-[#5B4CD7]">
            Create Your Own →
          </Button>
        </div>
      </header>

      <div className="max-w-screen-xl mx-auto px-4 py-8">
        {/* Page title */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white tracking-tight mb-1">
            Video Gallery
          </h1>
          <p className="text-sm text-gray-500">
            {loading ? 'Loading videos…' : `${videos.length} public video${videos.length !== 1 ? 's' : ''} created with BOSS Videos`}
          </p>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-2 border-gray-600 border-t-[#6B5CE7] rounded-full animate-spin" />
          </div>
        )}

        {/* Error */}
        {error && (
          <div className="text-center py-20">
            <p className="text-red-400 text-sm">{error}</p>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && videos.length === 0 && (
          <div className="text-center py-20">
            <div className="text-4xl mb-4">🎬</div>
            <h2 className="text-lg font-bold text-white mb-2">No Videos Yet</h2>
            <p className="text-gray-500 text-sm mb-4">
              Be the first to create a video with BOSS Videos.
            </p>
            <Button size="md" color="primary" href="/video" className="bg-[#6B5CE7] hover:bg-[#5B4CD7]">
              Create a Video →
            </Button>
          </div>
        )}

        {/* Video grid */}
        {!loading && !error && videos.length > 0 && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
              {pageVideos.map(video => (
                <VideoCard key={video.id} video={video} />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2">
                <Button
                  size="xs"
                  color="secondary"
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  isDisabled={page === 1}
                >
                  ← Prev
                </Button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
                  <Button
                    key={p}
                    size="xs"
                    color={page === p ? 'primary' : 'secondary'}
                    onClick={() => setPage(p)}
                    className={page === p ? 'bg-[#6B5CE7] hover:bg-[#5B4CD7]' : ''}
                  >
                    {p}
                  </Button>
                ))}
                <Button
                  size="xs"
                  color="secondary"
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                  isDisabled={page === totalPages}
                >
                  Next →
                </Button>
              </div>
            )}
          </>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-gray-600 pt-12 pb-6">
          <p>
            BOSS Videos by{' '}
            <a href="https://cintrico.com" className="text-[#6B5CE7] hover:underline">
              Cintrico
            </a>
          </p>
          <p className="mt-1">
            <a href="/video" className="text-gray-500 hover:text-gray-300">
              Create your own video →
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
