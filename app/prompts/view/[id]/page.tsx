'use client';

import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { getCategoryMeta } from '@/lib/prompts/blocks';
import Link from 'next/link';
import { useParams } from 'next/navigation';

interface Comment {
  text: string;
  author: string;
  createdAt: string;
}

export default function SharedPromptViewerPage() {
  const params = useParams();
  const id = params.id as string;
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentText, setCommentText] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [userEmail, setUserEmail] = useState('');

  const reload = async () => {
    const { data: d } = await supabase.from('boss_projects').select('*').eq('id', id).eq('app', 'prompts').single();
    if (d) setData(d);
  };

  useEffect(() => {
    (async () => {
      const { data: d, error: e } = await supabase.from('boss_projects').select('*').eq('id', id).eq('app', 'prompts').single();
      if (e || !d) { setError('Prompt not found'); setLoading(false); return; }
      setData(d);
      setLoading(false);

      const { data: { session } } = await supabase.auth.getSession();
      if (session) { setUserId(session.user.id); setUserEmail(session.user.email || ''); }
    })();
  }, [id]);

  const addComment = async () => {
    if (!commentText.trim() || !data) return;
    const comments: Comment[] = data.content?.comments || [];
    comments.push({ text: commentText, author: userEmail || 'Anonymous', createdAt: new Date().toISOString() });
    await supabase.from('boss_projects').update({
      content: { ...data.content, comments },
      updated_at: new Date().toISOString(),
    }).eq('id', id);
    setCommentText('');
    reload();
  };

  if (loading) return <div className="min-h-screen bg-[#FAFAF8] flex items-center justify-center"><div className="w-6 h-6 border-2 border-gray-200 border-t-[#5DCAA5] rounded-full animate-spin" /></div>;
  if (error) return <div className="min-h-screen bg-[#FAFAF8] flex flex-col items-center justify-center gap-3"><div className="text-4xl">🔍</div><div className="text-lg font-semibold">{error}</div><Link href="/prompts" className="text-sm text-[#5DCAA5]">Go to Prompt Manager</Link></div>;

  const content = data.content;
  const blocks = content?.blocks || [];
  const comments: Comment[] = content?.comments || [];
  const compiledText = content?.compiledText || '';

  return (
    <div className="min-h-screen bg-[#FAFAF8]">
      <header className="flex items-center justify-between px-4 md:px-8 py-3 border-b border-gray-200 bg-white">
        <div className="flex items-center gap-2">
          <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-5 spin-slow" />
          <span className="text-sm font-bold tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
          <span className="text-gray-300 text-xs">/</span>
          <span className="text-xs text-gray-500">Shared Prompt</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => navigator.clipboard.writeText(window.location.href)} className="text-xs font-semibold text-[#5DCAA5] px-3 py-1.5 rounded-lg border border-gray-200">🔗 Copy Link</button>
          <button onClick={() => navigator.clipboard.writeText(compiledText)} className="text-xs font-semibold text-gray-600 px-3 py-1.5 rounded-lg border border-gray-200">📋 Copy Prompt</button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-4 py-6">
        <div className="mb-6">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-[#6B5CE7]/10 text-[#6B5CE7] capitalize">{content?.mode || 'general'} mode</span>
            <span className="text-xs text-gray-400">{blocks.length} blocks · ~{content?.tokenEstimate || '?'} tokens</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight">{data.title}</h1>
          <p className="text-xs text-gray-400 mt-1">Shared {new Date(data.created_at).toLocaleDateString()}</p>
        </div>

        {/* Blocks view */}
        <div className="space-y-3 mb-6">
          {blocks.map((block: any, i: number) => {
            const meta = getCategoryMeta(block.category);
            return (
              <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 border-l-3" style={{ borderLeftColor: meta.color, borderLeftWidth: 3 }}>
                <div className="flex items-center gap-1.5 mb-1">
                  <span className="text-xs" style={{ color: meta.color }}>{meta.icon}</span>
                  <span className="text-xs font-semibold">{block.label}</span>
                  <span className="text-[10px] text-gray-400 px-1.5 py-0.5 bg-gray-50 rounded capitalize">{block.category.replace(/_/g, ' ')}</span>
                  {block.weight >= 8 && <span className="text-[9px] bg-red-50 text-red-500 px-1 rounded">critical</span>}
                </div>
                <div className="text-sm text-gray-700 leading-relaxed font-mono">{block.content}</div>
              </div>
            );
          })}
        </div>

        {/* Compiled text */}
        {compiledText && (
          <div className="mb-6">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Compiled Prompt</div>
            <pre className="bg-[#0d1117] text-[#e6edf3] rounded-xl p-5 text-xs font-mono overflow-auto max-h-[300px] whitespace-pre-wrap leading-relaxed">{compiledText}</pre>
          </div>
        )}

        {/* Comments / Review */}
        <div className="mb-8">
          <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">💬 Review Comments <span className="text-xs text-gray-400 font-normal">{comments.length}</span></h3>

          {comments.map((c, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-lg px-4 py-3 mb-2">
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-semibold">{c.author}</span>
                <span className="text-[10px] text-gray-400">{new Date(c.createdAt).toLocaleString()}</span>
              </div>
              <p className="text-sm text-gray-600">{c.text}</p>
            </div>
          ))}

          {userId ? (
            <div className="flex gap-2 mt-3">
              <input value={commentText} onChange={(e) => setCommentText(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addComment()}
                placeholder="Add a review comment..."
                className="flex-1 px-3 py-2 border border-gray-200 rounded-lg text-sm outline-none focus:border-[#5DCAA5]" />
              <button onClick={addComment} disabled={!commentText.trim()}
                className="px-4 py-2 bg-[#5DCAA5] text-white rounded-lg text-sm font-semibold disabled:opacity-40">Post</button>
            </div>
          ) : (
            <p className="text-xs text-gray-400 mt-2"><Link href="/settings" className="text-[#5DCAA5]">Sign in</Link> to leave a review comment</p>
          )}
        </div>
      </div>

      <footer className="py-4 px-4 border-t border-gray-200 text-center text-[11px] text-gray-400">
        Shared from <a href="https://boss.ceo/prompts" className="text-[#5DCAA5]">BOSS Prompt Manager</a> by Cintrico
      </footer>
    </div>
  );
}
