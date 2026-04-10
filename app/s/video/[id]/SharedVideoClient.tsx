'use client';

import { useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import { Button, Input, Textarea, Badge, Avatar } from '@/components/ui';

const VideoPlayer = dynamic(() => import('@/components/video/VideoPlayer'), { ssr: false });

const MEDIA_WORKER = 'https://boss-media.cendien.workers.dev';
const BASE_URL = typeof window !== 'undefined' ? window.location.origin : 'https://boss.ceo';

interface Comment {
  id: string;
  author: string;
  text: string;
  reaction?: 'approve' | 'reject' | 'changes';
  createdAt: string;
}

interface RelatedVideo {
  id: string;
  title: string;
  createdAt: string;
  scenes?: number;
  duration?: number;
  primaryColor?: string;
}

function fmtDuration(s: number) {
  const m = Math.floor(s / 60);
  const sec = Math.floor(s % 60);
  return `${m}:${String(sec).padStart(2, '0')}`;
}

// ── Simple SVG QR placeholder ─────────────────────────────────────────────────
// Generates a simple placeholder QR-like SVG (not a real QR code — for display
// purposes; real QR generation would require a library).
function QRCodeSvg({ url, size = 120 }: { url: string; size?: number }) {
  // Deterministic pseudo-random grid from URL hash
  const grid = 21; // 21x21 modules (QR Version 1 size)
  const cell = size / grid;

  // Generate a stable pattern from the URL string
  function shouldFill(r: number, c: number): boolean {
    // Finder patterns (3 corners)
    if (r < 7 && c < 7) return (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
    if (r < 7 && c >= grid - 7) {
      const cc = c - (grid - 7);
      return (r === 0 || r === 6 || cc === 0 || cc === 6 || (r >= 2 && r <= 4 && cc >= 2 && cc <= 4));
    }
    if (r >= grid - 7 && c < 7) {
      const rr = r - (grid - 7);
      return (rr === 0 || rr === 6 || c === 0 || c === 6 || (rr >= 2 && rr <= 4 && c >= 2 && c <= 4));
    }
    // Timing patterns
    if (r === 6 || c === 6) return (r + c) % 2 === 0;
    // Data modules — pseudo-random from URL
    let hash = 0;
    for (let i = 0; i < url.length; i++) {
      hash = ((hash << 5) - hash + url.charCodeAt(i)) | 0;
    }
    const seed = (r * 31 + c * 17 + Math.abs(hash) % 97) % 100;
    return seed > 40;
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      xmlns="http://www.w3.org/2000/svg"
      style={{ borderRadius: 6, background: 'white', padding: 4 }}
    >
      {Array.from({ length: grid }, (_, r) =>
        Array.from({ length: grid }, (_, c) =>
          shouldFill(r, c) ? (
            <rect
              key={`${r}-${c}`}
              x={c * cell}
              y={r * cell}
              width={cell - 0.3}
              height={cell - 0.3}
              fill="#1a1a1a"
            />
          ) : null
        )
      )}
    </svg>
  );
}

// ── Related video thumbnail card ──────────────────────────────────────────────
function RelatedCard({ video }: { video: RelatedVideo }) {
  const primaryColor = video.primaryColor ?? '#6B5CE7';
  const duration = video.duration ?? 0;
  const scenes = video.scenes ?? 0;

  return (
    <a
      href={`/s/video/${video.id}`}
      className="group block bg-[#0f0f0f] border border-gray-800 rounded-xl overflow-hidden hover:border-[#6B5CE7]/40 hover:-translate-y-0.5 transition-all duration-200"
    >
      {/* Mini thumbnail */}
      <div
        className="relative w-full"
        style={{
          aspectRatio: '16/9',
          background: `linear-gradient(135deg, #0a0a0a, #111118)`,
        }}
      >
        <div
          className="absolute inset-0"
          style={{ background: `linear-gradient(135deg, ${primaryColor}1a 0%, transparent 60%)` }}
        />
        <div
          className="absolute top-0 left-0 right-0 h-0.5"
          style={{ background: primaryColor, opacity: 0.7 }}
        />
        <div className="absolute inset-0 flex items-center justify-center">
          <div
            className="w-8 h-8 rounded-full flex items-center justify-center"
            style={{ background: `${primaryColor}22`, border: `1px solid ${primaryColor}44` }}
          >
            <svg width="10" height="10" viewBox="0 0 14 14" fill={primaryColor}>
              <path d="M3 2l9 5-9 5z" />
            </svg>
          </div>
        </div>
        {scenes > 0 && (
          <div className="absolute bottom-1.5 left-2 right-2 flex gap-1">
            <span
              className="text-[8px] font-semibold px-1.5 py-0.5 rounded-full text-white"
              style={{ background: primaryColor }}
            >
              {scenes}s
            </span>
            <span className="text-[8px] font-semibold px-1.5 py-0.5 rounded-full text-white bg-white/10">
              {fmtDuration(duration)}
            </span>
          </div>
        )}
      </div>
      <div className="p-2.5">
        <div className="text-xs font-semibold text-white line-clamp-2 leading-tight mb-1">
          {video.title}
        </div>
        <div className="text-[10px] text-gray-600">
          {new Date(video.createdAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
        </div>
      </div>
    </a>
  );
}

// ── Main client component ─────────────────────────────────────────────────────
export default function SharedVideoClient({ videoId }: { videoId: string }) {
  const [video, setVideo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [comments, setComments] = useState<Comment[]>([]);
  const [newComment, setNewComment] = useState('');
  const [authorName, setAuthorName] = useState('');
  const [reaction, setReaction] = useState<'approve' | 'reject' | 'changes' | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [shortUrl, setShortUrl] = useState('');
  const [generatingLink, setGeneratingLink] = useState(false);
  const [showQR, setShowQR] = useState(false);
  const [relatedVideos, setRelatedVideos] = useState<RelatedVideo[]>([]);

  useEffect(() => {
    if (!videoId) return;

    async function load() {
      try {
        const res = await fetch(`${MEDIA_WORKER}/get/${videoId}`);
        if (!res.ok) throw new Error('Video not found');
        const data = await res.json();
        setVideo(data);
        setComments(data.data?.comments || []);
      } catch (e: any) {
        setError(e.message);
      } finally {
        setLoading(false);
      }
    }

    async function loadRelated() {
      try {
        const res = await fetch(`${MEDIA_WORKER}/list?type=video&public=true&limit=20`);
        if (!res.ok) return;
        const data = await res.json();
        const items: RelatedVideo[] = (data.items || [])
          .filter((item: any) => item.id !== videoId)
          .slice(0, 6)
          .map((item: any) => ({
            id: item.id,
            title: item.title ?? 'Untitled Video',
            createdAt: item.createdAt ?? new Date().toISOString(),
            scenes: item.scenes ?? item.data?.composition?.scenes?.length ?? 0,
            duration: item.duration ?? item.data?.composition?.totalDuration ?? 0,
            primaryColor: item.data?.composition?.style?.primaryColor ?? '#6B5CE7',
          }));
        setRelatedVideos(items);
      } catch { /* ignore */ }
    }

    load();
    loadRelated();
  }, [videoId]);

  const addComment = async () => {
    if (!newComment.trim() || !authorName.trim()) return;
    setSubmitting(true);

    const comment: Comment = {
      id: Date.now().toString(36),
      author: authorName,
      text: newComment,
      reaction: reaction || undefined,
      createdAt: new Date().toISOString(),
    };

    const updatedComments = [...comments, comment];
    setComments(updatedComments);

    try {
      await fetch(`${MEDIA_WORKER}/save`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'video',
          title: video.title,
          data: { ...video.data, comments: updatedComments },
          userId: video.userId,
          isPublic: true,
        }),
      });
    } catch { /* best effort */ }

    setNewComment('');
    setReaction('');
    setSubmitting(false);
  };

  const copyDirectLink = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const generateAndCopyShortLink = async () => {
    if (shortUrl) {
      navigator.clipboard.writeText(shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      return;
    }
    setGeneratingLink(true);
    try {
      const res = await fetch('/api/video/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ videoId, title: video?.title }),
      });
      const data = await res.json();
      if (data.shortUrl) {
        setShortUrl(data.shortUrl);
        navigator.clipboard.writeText(data.shortUrl);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch { /* ignore */ }
    setGeneratingLink(false);
  };

  const composition = video?.data?.composition;
  const approveCount = comments.filter(c => c.reaction === 'approve').length;
  const rejectCount = comments.filter(c => c.reaction === 'reject').length;
  const changesCount = comments.filter(c => c.reaction === 'changes').length;
  const primaryColor = composition?.style?.primaryColor ?? '#6B5CE7';
  const shareLink = shortUrl || (typeof window !== 'undefined' ? window.location.href : '');

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-gray-600 border-t-[#6B5CE7] rounded-full animate-spin" />
      </div>
    );
  }

  if (error || !composition) {
    return (
      <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center text-center p-8">
        <div>
          <div className="text-4xl mb-4">🎬</div>
          <h2 className="text-xl font-bold text-white mb-2">Video Not Found</h2>
          <p className="text-gray-500 text-sm">
            {error || 'This video may have been deleted or the link is invalid.'}
          </p>
          <a href="/video" className="inline-block mt-4 text-sm text-[#6B5CE7] hover:underline">
            ← Back to BOSS Videos
          </a>
        </div>
      </div>
    );
  }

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
            <span className="text-xs text-gray-400">Shared</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="xs"
              color="secondary"
              onClick={generateAndCopyShortLink}
              isDisabled={generatingLink}
            >
              {generatingLink ? '...' : copied ? '✓ Copied!' : '🔗 Short Link'}
            </Button>
            <Button size="xs" color="secondary" onClick={copyDirectLink}>
              {copied ? '✓' : 'Copy Link'}
            </Button>
            <Button size="xs" color="primary" href="/video" className="bg-[#6B5CE7] hover:bg-[#5B4CD7]">
              Create Your Own →
            </Button>
          </div>
        </div>
      </header>

      <div className="max-w-screen-xl mx-auto px-4 py-6">
        {/* Title + meta */}
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-white tracking-tight">{video.title}</h1>
          <div className="flex items-center gap-3 mt-1 text-xs text-gray-500 flex-wrap">
            <span>{composition.scenes?.length || 0} scenes</span>
            <span>·</span>
            <span>{composition.totalDuration || 0}s total</span>
            <span>·</span>
            <span>{new Date(video.createdAt).toLocaleDateString()}</span>
            {comments.length > 0 && (
              <>
                <span>·</span>
                <span>{comments.length} comment{comments.length !== 1 ? 's' : ''}</span>
              </>
            )}
          </div>
        </div>

        {/* Video Player */}
        <div className="bg-[#111] rounded-xl overflow-hidden border border-gray-800 mb-6">
          <VideoPlayer composition={composition} />
        </div>

        {/* Creator info + Share row */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          {/* Creator card */}
          <div className="flex-1 bg-[#111] border border-gray-800 rounded-xl p-4">
            <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-3">Creator</div>
            <div className="flex items-center gap-3">
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold text-white shrink-0"
                style={{ background: primaryColor }}
              >
                {(video.userId ?? 'A').slice(0, 1).toUpperCase()}
              </div>
              <div>
                <div className="text-sm font-semibold text-white">
                  {video.userId && video.userId !== 'anonymous' ? video.userId : 'BOSS Videos Creator'}
                </div>
                <div className="text-[10px] text-gray-500">
                  Created {new Date(video.createdAt).toLocaleDateString(undefined, {
                    year: 'numeric', month: 'long', day: 'numeric',
                  })}
                </div>
              </div>
            </div>
            {/* Stats row */}
            <div className="flex gap-4 mt-3 pt-3 border-t border-gray-800">
              <div>
                <div className="text-base font-bold text-white">{composition.scenes?.length ?? 0}</div>
                <div className="text-[10px] text-gray-500">Scenes</div>
              </div>
              <div>
                <div className="text-base font-bold text-white">
                  {fmtDuration(composition.totalDuration ?? 0)}
                </div>
                <div className="text-[10px] text-gray-500">Duration</div>
              </div>
              <div>
                <div className="text-base font-bold text-white">{comments.length}</div>
                <div className="text-[10px] text-gray-500">Comments</div>
              </div>
            </div>
          </div>

          {/* Share panel */}
          <div className="bg-[#111] border border-gray-800 rounded-xl p-4 sm:w-64">
            <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider mb-3">Share</div>
            {/* Short URL display */}
            <div className="bg-[#0a0a0a] border border-gray-700 rounded-lg px-3 py-2 mb-3 flex items-center gap-2">
              <span className="text-[11px] text-gray-400 truncate flex-1">
                {shortUrl || `boss.ceo/s/video/${videoId.slice(0, 8)}…`}
              </span>
            </div>
            <div className="flex gap-2 mb-3">
              <Button
                size="sm"
                color="primary"
                onClick={generateAndCopyShortLink}
                isDisabled={generatingLink}
                className="flex-1"
                style={{ background: primaryColor }}
              >
                {generatingLink ? 'Generating…' : copied ? '✓ Copied!' : shortUrl ? 'Copy Short URL' : 'Get Short URL'}
              </Button>
              <Button
                size="sm"
                color="secondary"
                onClick={() => setShowQR(v => !v)}
                title="Show QR Code"
              >
                QR
              </Button>
            </div>
            {/* QR Code */}
            {showQR && (
              <div className="flex flex-col items-center gap-2 p-3 bg-white rounded-xl">
                <QRCodeSvg url={shareLink} size={96} />
                <span className="text-[9px] text-gray-500 text-center break-all">{shareLink}</span>
              </div>
            )}
          </div>
        </div>

        {/* Reaction Summary */}
        {comments.length > 0 && (
          <div className="flex gap-3 mb-6 flex-wrap">
            {approveCount > 0 && (
              <Badge color="success" size="md">✓ {approveCount} Approved</Badge>
            )}
            {changesCount > 0 && (
              <Badge color="warning" size="md">✎ {changesCount} Needs Changes</Badge>
            )}
            {rejectCount > 0 && (
              <Badge color="error" size="md">✗ {rejectCount} Rejected</Badge>
            )}
          </div>
        )}

        {/* Narration Script */}
        {composition.narrationScript && (
          <div className="bg-[#111] border border-gray-800 rounded-xl p-5 mb-6">
            <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Narration Script</div>
            <p className="text-sm text-gray-300 leading-relaxed">{composition.narrationScript}</p>
          </div>
        )}

        {/* Scene Breakdown */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-5 mb-6">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Scenes ({composition.scenes?.length})
          </div>
          <div className="space-y-2">
            {composition.scenes?.map((scene: any, i: number) => (
              <div key={i} className="flex items-center gap-3 text-sm">
                <span className="text-xs text-gray-600 w-6">{i + 1}</span>
                <span
                  className="text-[10px] px-2 py-0.5 rounded font-mono uppercase"
                  style={{
                    background: `${primaryColor}20`,
                    color: primaryColor,
                  }}
                >
                  {scene.type}
                </span>
                <span className="text-gray-300 truncate">
                  {scene.content?.heading || scene.content?.text || scene.content?.quote?.text || ''}
                </span>
                <span className="text-gray-600 ml-auto text-xs shrink-0">{scene.duration}s</span>
              </div>
            ))}
          </div>
        </div>

        {/* Comments Section */}
        <div className="bg-[#111] border border-gray-800 rounded-xl p-5 mb-6">
          <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">
            Team Review ({comments.length} comment{comments.length !== 1 ? 's' : ''})
          </div>

          {comments.length > 0 && (
            <div className="space-y-3 mb-5">
              {comments.map(c => (
                <div key={c.id} className="flex gap-3">
                  <Avatar
                    size="sm"
                    initials={c.author.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                    className="shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-white">{c.author}</span>
                      {c.reaction && (
                        <Badge
                          size="sm"
                          color={c.reaction === 'approve' ? 'success' : c.reaction === 'reject' ? 'error' : 'warning'}
                        >
                          {c.reaction === 'approve' ? '✓ Approved' : c.reaction === 'reject' ? '✗ Rejected' : '✎ Needs Changes'}
                        </Badge>
                      )}
                      <span className="text-[10px] text-gray-600">
                        {new Date(c.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-sm text-gray-400 mt-0.5">{c.text}</p>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="border-t border-gray-800 pt-4">
            <div className="flex gap-2 mb-3">
              <Input
                value={authorName}
                onChange={e => setAuthorName(e.target.value)}
                placeholder="Your name"
                wrapperClassName="flex-1"
              />
              <div className="flex gap-1">
                {(['approve', 'changes', 'reject'] as const).map(r => (
                  <Button
                    key={r}
                    size="sm"
                    color={reaction === r ? 'primary' : 'secondary'}
                    onClick={() => setReaction(reaction === r ? '' : r)}
                  >
                    {r === 'approve' ? '✓' : r === 'reject' ? '✗' : '✎'}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Textarea
                value={newComment}
                onChange={e => setNewComment(e.target.value)}
                placeholder="Add your feedback..."
                rows={2}
                wrapperClassName="flex-1"
              />
              <Button
                size="md"
                color="primary"
                onClick={addComment}
                isDisabled={!newComment.trim() || !authorName.trim() || submitting}
                className="self-end bg-[#6B5CE7] hover:bg-[#5B4CD7]"
              >
                {submitting ? '...' : 'Send'}
              </Button>
            </div>
          </div>
        </div>

        {/* More Videos */}
        {relatedVideos.length > 0 && (
          <div className="mb-8">
            <div className="flex items-center justify-between mb-3">
              <div className="text-xs font-semibold text-gray-500 uppercase tracking-wider">More Videos</div>
              <a href="/s/videos" className="text-[11px] text-[#6B5CE7] hover:underline">View all →</a>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
              {relatedVideos.map(v => (
                <RelatedCard key={v.id} video={v} />
              ))}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="text-center text-xs text-gray-600 pb-8">
          <p>
            BOSS Videos by{' '}
            <a href="https://cintrico.com" className="text-[#6B5CE7] hover:underline">Cintrico</a>
          </p>
          <p className="mt-1">
            <a href="/video" className="text-gray-500 hover:text-gray-300">Create your own video →</a>
          </p>
        </div>
      </div>
    </div>
  );
}
