'use client';

import { useState, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import { useAnthropicKey } from '@/lib/use-anthropic-key';
import { AnthropicBanner } from '@/lib/anthropic-banner';
import { Button } from '@/components/ui';
import { Badge, BadgeWithDot } from '@/components/ui';
import { FeaturedIcon } from '@/components/ui';
import { SearchLg as Search01, Globe01, BookOpen01, Code02, Microscope } from '@untitledui/icons';

function Newspaper01({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
      <path d="M4 22h16a2 2 0 002-2V4a2 2 0 00-2-2H8a2 2 0 00-2 2v16a2 2 0 01-2 2zm0 0a2 2 0 01-2-2v-9c0-1.1.9-2 2-2h2" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M18 14h-8M15 18h-5M10 6h8v4h-8V6z" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

const focusModes = [
  { id: 'web', label: 'Web', icon: Globe01 },
  { id: 'academic', label: 'Academic', icon: BookOpen01 },
  { id: 'news', label: 'News', icon: Newspaper01 },
  { id: 'code', label: 'Code', icon: Code02 },
  { id: 'deep', label: 'Deep', icon: Microscope },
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
          <Button
            key={m.id}
            size="xs"
            color={mode === m.id ? 'primary-teal' : 'secondary'}
            onClick={() => setMode(m.id)}
          >
            {m.label}
          </Button>
        ))}
      </div>

      <div className="max-w-5xl mx-auto px-6 pb-8">
        {/* Search */}
        <div className="flex gap-2 bg-white rounded-xl border border-gray-200 p-1.5 shadow-sm">
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search()}
            placeholder="Ask anything..."
            className="flex-1 outline-none text-[15px] px-3 py-2.5 bg-transparent text-gray-900 placeholder:text-gray-400"
          />
          <Button
            color="primary-teal"
            size="md"
            onClick={search}
            isDisabled={loading}
            isLoading={loading}
            iconLeading={Search01}
          >
            {loading ? 'Searching...' : 'Search'}
          </Button>
        </div>

        {/* Focus modes */}
        <div className="flex gap-1.5 mt-3 flex-wrap">
          {focusModes.map((f) => {
            const IconComp = f.icon;
            return (
              <button
                key={f.id}
                onClick={() => setFocus(f.id)}
                className={`text-xs font-medium px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-colors ${
                  focus === f.id
                    ? 'bg-[#E1F5EE] text-[#0F6E56] border-[#5DCAA5]'
                    : 'bg-white text-gray-500 border-gray-200 hover:border-[#5DCAA5]'
                }`}
              >
                <IconComp className="size-3.5" />
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Suggestions */}
        {!results && !loading && (
          <div className="mt-10">
            <p className="text-[13px] text-gray-400 mb-3 font-medium">Try asking:</p>
            <div className="flex flex-col gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  onClick={() => setQuery(s)}
                  className="text-left p-3 bg-white border border-gray-200 rounded-lg text-sm text-gray-600 hover:border-[#5DCAA5] hover:bg-[#f0fdf8] transition-colors flex items-center gap-2.5"
                >
                  <Search01 className="size-4 text-gray-400 shrink-0" />
                  {s}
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
          <div className="mt-6 flex flex-col lg:flex-row gap-4">
            {/* Main answer */}
            <div className="flex-1 min-w-0">
              <div className="bg-white rounded-xl border border-gray-200 p-5">
                <div className="flex items-center gap-2 mb-3">
                  <FeaturedIcon size="sm" color="purple" theme="dark">
                    <span className="text-[11px] font-bold">A</span>
                  </FeaturedIcon>
                  <span className="text-[13px] font-semibold text-gray-700">Atlas</span>
                  <Badge color="purple" size="sm">Research Agent</Badge>
                </div>
                <div className="text-sm leading-relaxed text-gray-700 whitespace-pre-wrap">{results.answer}</div>
              </div>
            </div>

            {/* Sources sidebar */}
            {results.sources.length > 0 && (
              <div className="lg:w-80 shrink-0">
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
