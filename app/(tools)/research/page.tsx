'use client';

import { useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAnthropicKey } from '@/lib/use-anthropic-key';
import { AnthropicBanner } from '@/lib/anthropic-banner';

const TEAL = '#5DCAA5';
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

const focusModes = [
  { id: 'web', label: 'Web', icon: '🌐' },
  { id: 'academic', label: 'Academic', icon: '📚' },
  { id: 'news', label: 'News', icon: '📰' },
  { id: 'code', label: 'Code', icon: '💻' },
  { id: 'deep', label: 'Deep', icon: '🔬' },
];

const modes = [
  { id: 'speed', label: 'Speed' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'quality', label: 'Quality' },
];

const suggestions = [
  'What is the current state of AI regulation in the EU?',
  'Compare Cloudflare Workers vs AWS Lambda for edge computing',
  'Latest developments in agentic AI frameworks 2026',
  'How does multi-agent orchestration work?',
];

export default function ResearchPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ answer: string; sources: { title: string; url: string }[]; query: string; timestamp: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [mode, setMode] = useState('balanced');
  const [focus, setFocus] = useState('web');
  const { user, hasKey, loading: authLoading } = useAnthropicKey();
  const inputRef = useRef<HTMLInputElement>(null);

  const search = async () => {
    if (!query.trim() || loading) return;
    if (!user) { alert('Sign in at boss.ceo/settings to use Research'); return; }
    if (!hasKey) { alert('Add your Anthropic API key at boss.ceo/settings'); return; }
    setLoading(true);
    setResults(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const response = await fetch(SB_URL + '/functions/v1/boss-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session!.access_token },
        body: JSON.stringify({
          provider: 'anthropic', app: 'research',
          model: 'claude-sonnet-4-20250514', max_tokens: 2000,
          tools: [{ type: 'web_search_20250305', name: 'web_search' }],
          messages: [{
            role: 'user',
            content: `You are BOSS Research, an AI search engine by Cintrico. Answer this query with cited sources. Be concise but comprehensive. Focus: ${focus}. Mode: ${mode}.\n\nQuery: "${query.trim()}"\n\nFormat: 1. Direct answer (2-3 paragraphs) 2. Key facts as bullets 3. Sources`,
          }],
        }),
      });
      const data = await response.json();
      console.log('[Research] Proxy response:', data);
      let answer = '';
      const sources: { title: string; url: string }[] = [];
      if (!response.ok || data.error) {
        answer = `Error: ${typeof data.error === 'string' ? data.error : JSON.stringify(data.error || data)}`;
      } else if (data.content) {
        for (const block of data.content) {
          if (block.type === 'text') answer += block.text;
          if (block.type === 'web_search_tool_result' && block.content) {
            for (const item of block.content) {
              if (item.type === 'web_search_result') sources.push({ title: item.title || 'Source', url: item.url });
            }
          }
        }
      }
      setResults({ answer, sources, query: query.trim(), timestamp: new Date().toISOString() });
    } catch (err: any) {
      const msg = typeof err === 'string' ? err : err?.message || JSON.stringify(err);
      setResults({ answer: `Error: ${msg}`, sources: [], query: query.trim(), timestamp: new Date().toISOString() });
    }
    setLoading(false);
  };

  return (
    <div className="h-full overflow-auto">
      <AnthropicBanner user={user} hasKey={hasKey} loading={authLoading} />
      {/* Mode bar */}
      <div className="flex items-center justify-center py-2 gap-1.5">
        {modes.map((m) => (
          <button key={m.id} onClick={() => setMode(m.id)}
            className={`text-[11px] font-medium px-3 py-1 rounded-md border transition-colors ${mode === m.id ? 'bg-[#5DCAA5] text-white border-[#5DCAA5]' : 'bg-white text-gray-500 border-gray-200 hover:border-[#5DCAA5]'}`}>
            {m.label}
          </button>
        ))}
      </div>

      <div className="max-w-2xl mx-auto px-4 pb-8">
        {/* Search */}
        <div className="flex gap-2 bg-white rounded-xl border border-gray-200 p-1.5 shadow-sm">
          <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && search()}
            placeholder="Ask anything..." className="flex-1 outline-none text-[15px] px-3 py-2.5 bg-transparent" />
          <button onClick={search} disabled={loading}
            className="bg-[#5DCAA5] text-white rounded-lg px-6 py-2.5 text-sm font-semibold hover:bg-[#0F8A8A] transition-colors disabled:opacity-50">
            {loading ? 'Searching...' : 'Search'}
          </button>
        </div>

        {/* Focus modes */}
        <div className="flex gap-1.5 mt-3 flex-wrap">
          {focusModes.map((f) => (
            <button key={f.id} onClick={() => setFocus(f.id)}
              className={`text-xs font-medium px-3 py-1.5 rounded-lg border flex items-center gap-1 transition-colors ${focus === f.id ? 'bg-[#E1F5EE] text-[#0F6E56] border-[#5DCAA5]' : 'bg-white text-gray-500 border-gray-200 hover:border-[#5DCAA5]'}`}>
              {f.icon} {f.label}
            </button>
          ))}
        </div>

        {/* Suggestions */}
        {!results && !loading && (
          <div className="mt-10">
            <p className="text-[13px] text-gray-400 mb-3 font-medium">Try asking:</p>
            <div className="flex flex-col gap-2">
              {suggestions.map((s) => (
                <button key={s} onClick={() => setQuery(s)}
                  className="text-left p-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-600 hover:border-[#5DCAA5] hover:bg-[#f0fdf8] transition-colors">
                  🔍 {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="mt-10 flex flex-col items-center gap-4">
            <div className="w-10 h-10 border-3 border-gray-200 border-t-[#5DCAA5] rounded-full animate-spin" />
            <p className="text-sm text-gray-500">{focus === 'deep' ? 'Deep research (10+ sources)...' : 'Searching the web...'}</p>
          </div>
        )}

        {/* Results */}
        {results && !loading && (
          <div className="mt-6">
            <div className="bg-white rounded-xl border border-gray-200 p-5 mb-4">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-6 h-6 rounded-md bg-[#6B5CE7] flex items-center justify-center text-white text-[11px] font-bold">A</div>
                <span className="text-[13px] font-semibold text-gray-700">Atlas</span>
                <span className="text-[11px] text-gray-400">Research Agent</span>
              </div>
              <div className="text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">{results.answer}</div>
            </div>

            {results.sources.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Sources ({results.sources.length})</p>
                <div className="flex flex-col gap-1.5">
                  {results.sources.slice(0, 8).map((s, i) => (
                    <a key={i} href={s.url} target="_blank" rel="noopener"
                      className="flex items-center gap-2.5 p-2.5 bg-white border border-gray-200 rounded-lg hover:border-[#5DCAA5] transition-colors">
                      <div className="w-5 h-5 rounded bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-500 shrink-0">{i + 1}</div>
                      <div className="min-w-0 flex-1">
                        <div className="text-[13px] font-medium text-gray-900 truncate">{s.title}</div>
                        <div className="text-[11px] text-[#0F6E56] truncate">{s.url}</div>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
