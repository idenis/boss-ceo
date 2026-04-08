'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { addNote, deleteNote, addReaction, incrementViews, isShareExpired, type CaptureNote, type ReactionType } from '@/lib/capture/storage';
import Link from 'next/link';
import { useParams } from 'next/navigation';

const REACTIONS: { type: ReactionType; emoji: string; label: string }[] = [
  { type: 'like', emoji: '👍', label: 'Helpful' },
  { type: 'helpful', emoji: '💡', label: 'Insightful' },
  { type: 'outdated', emoji: '⏰', label: 'Outdated' },
  { type: 'question', emoji: '❓', label: 'Question' },
];

export default function CaptureViewerPage() {
  const params = useParams();
  const id = params.id as string;
  const [capture, setCapture] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [noteText, setNoteText] = useState('');
  const [userId, setUserId] = useState<string | null>(null);

  const reload = async () => {
    const { data } = await supabase.from('boss_projects').select('*').eq('id', id).eq('app', 'capture').single();
    if (data) setCapture(data);
  };

  useEffect(() => {
    (async () => {
      const { data, error: err } = await supabase
        .from('boss_projects').select('*').eq('id', id).eq('app', 'capture').single();

      if (err || !data) { setError('Capture not found'); setLoading(false); return; }

      // Check share expiry
      if (isShareExpired(data.content)) { setError('This share link has expired'); setLoading(false); return; }

      setCapture(data);
      setLoading(false);

      // Track view
      incrementViews(id).catch(() => {});

      // Check auth
      const { data: { session } } = await supabase.auth.getSession();
      if (session) setUserId(session.user.id);
    })();
  }, [id]);

  const handleAddNote = async () => {
    if (!noteText.trim()) return;
    await addNote(id, noteText.trim());
    setNoteText('');
    reload();
  };

  const handleDeleteNote = async (noteId: string) => {
    await deleteNote(id, noteId);
    reload();
  };

  const handleReaction = async (type: ReactionType) => {
    await addReaction(id, type);
    reload();
  };

  if (loading) {
    return <div className="min-h-screen bg-[#FAFAF8] flex items-center justify-center"><div className="w-6 h-6 border-2 border-gray-200 border-t-[#5DCAA5] rounded-full animate-spin" /></div>;
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#FAFAF8] flex flex-col items-center justify-center gap-4">
        <div className="text-4xl">{error.includes('expired') ? '⏰' : '🔍'}</div>
        <div className="text-lg font-semibold">{error}</div>
        <Link href="/capture" className="text-sm text-[#5DCAA5] font-semibold hover:underline">Go to Capture</Link>
      </div>
    );
  }

  const content = capture.content;
  const isVideo = content?.type === 'video';
  const steps = content?.steps || [];
  const notes: CaptureNote[] = content?.notes || [];
  const reactions: Record<string, string[]> = content?.reactions || {};
  const views = content?.views || 0;

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      {/* Header */}
      <header className="flex items-center justify-between px-4 md:px-8 py-3 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-2">
          <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-5 spin-slow" />
          <span className="text-sm font-bold tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
          <span className="text-gray-300 text-xs">/</span>
          <span className="text-xs text-gray-500">Capture</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigator.clipboard.writeText(window.location.href)}
            className="text-xs font-semibold text-[#5DCAA5] hover:text-[#0F8A8A] px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#5DCAA5]">
            🔗 Copy Link
          </button>
          <Link href="/capture" className="text-xs text-gray-400 hover:text-gray-600 px-2">Back</Link>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Title + meta */}
        <div className="mb-4">
          <div className="flex items-center gap-2 mb-1 flex-wrap">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isVideo ? 'bg-[#C026A6]/10 text-[#C026A6]' : 'bg-[#6B5CE7]/10 text-[#6B5CE7]'}`}>
              {isVideo ? '🎥 Video' : '📘 Guide'}
            </span>
            <span className="text-xs text-gray-400">{new Date(capture.created_at).toLocaleDateString()}</span>
            <span className="text-xs text-gray-300">·</span>
            <span className="text-xs text-gray-400">👁 {views} views</span>
            {content.shareExpiry && (
              <span className="text-xs text-amber-500">⏰ Expires {new Date(content.shareExpiry).toLocaleDateString()}</span>
            )}
          </div>
          <h1 className="text-xl font-bold tracking-tight">{capture.title}</h1>
        </div>

        {/* Video */}
        {isVideo && content.videoUrl && (
          <div className="bg-black rounded-xl overflow-hidden mb-4">
            <video src={content.videoUrl} controls className="w-full max-h-[450px]" />
          </div>
        )}

        {/* SOP steps */}
        {!isVideo && steps.length > 0 && (
          <div className="space-y-3 mb-6">
            {steps.map((step: any, i: number) => (
              <div key={step.id || i} className="bg-white border border-gray-200 rounded-xl p-5">
                <div className="flex gap-4">
                  <div className="w-8 h-8 rounded-full bg-[#6B5CE7] text-white flex items-center justify-center text-sm font-bold shrink-0">{step.stepNumber || i + 1}</div>
                  <div>
                    <h3 className="text-[15px] font-semibold mb-1">{step.title}</h3>
                    <p className="text-sm text-gray-500 leading-relaxed">{step.description}</p>
                    {step.screenshot && <img src={step.screenshot} alt="" className="mt-3 rounded-lg border max-w-full" />}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Reactions */}
        <div className="flex items-center gap-2 mb-6 flex-wrap">
          {REACTIONS.map((r) => {
            const count = reactions[r.type]?.length || 0;
            const active = userId && reactions[r.type]?.includes(userId);
            return (
              <button key={r.type} onClick={() => handleReaction(r.type)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${active ? 'bg-[#5DCAA5]/10 border-[#5DCAA5] text-[#0F8A8A]' : 'border-gray-200 text-gray-500 hover:border-gray-300'}`}>
                {r.emoji} {r.label} {count > 0 && <span className="font-bold">{count}</span>}
              </button>
            );
          })}
        </div>

        {/* Notes / Comments */}
        <div className="mb-8">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">💬 Notes <span className="text-xs text-gray-400 font-normal">{notes.length}</span></h3>

          {notes.map((note) => (
            <div key={note.id} className="bg-white border border-gray-200 rounded-lg px-4 py-3 mb-2 group">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-xs font-semibold">{note.userName}</span>
                    <span className="text-[10px] text-gray-400">{new Date(note.createdAt).toLocaleString()}</span>
                  </div>
                  <p className="text-sm text-gray-600">{note.text}</p>
                </div>
                {userId === note.userId && (
                  <button onClick={() => handleDeleteNote(note.id)}
                    className="text-xs text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">✕</button>
                )}
              </div>
            </div>
          ))}

          {/* Add note */}
          {userId ? (
            <div className="flex gap-2 mt-3">
              <input value={noteText} onChange={(e) => setNoteText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleAddNote()}
                placeholder="Add a note..."
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
              <button onClick={handleAddNote} disabled={!noteText.trim()}
                className="px-4 py-2 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold hover:bg-[#0F8A8A] disabled:opacity-40">Post</button>
            </div>
          ) : (
            <p className="text-xs text-gray-400 mt-2">
              <Link href="/settings" className="text-[#5DCAA5] hover:underline">Sign in</Link> to leave a note
            </p>
          )}
        </div>

        {/* Export */}
        <div className="flex gap-2 justify-center">
          {isVideo && content.videoUrl && (
            <a href={content.videoUrl} download className="px-4 py-2 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold">⬇ Download</a>
          )}
          {!isVideo && steps.length > 0 && (
            <button onClick={() => {
              const md = `# ${capture.title}\n\n${steps.map((s: any) => `## Step ${s.stepNumber}: ${s.title}\n\n${s.description}\n`).join('\n')}`;
              const blob = new Blob([md], { type: 'text/markdown' });
              const a = document.createElement('a');
              a.href = URL.createObjectURL(blob);
              a.download = `${capture.title}.md`;
              a.click();
            }} className="px-4 py-2 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold">⬇ Download .md</button>
          )}
        </div>
      </div>

      <footer className="py-4 px-4 border-t border-gray-200 text-center text-[11px] text-gray-400 mt-8">
        Created with <a href="https://boss.ceo/capture" className="text-[#5DCAA5] hover:underline">BOSS Capture</a> by Cintrico
      </footer>
    </div>
  );
}
