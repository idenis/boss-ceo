'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAnthropicKey } from '@/lib/use-anthropic-key';
import { AnthropicBanner } from '@/lib/anthropic-banner';
import { Button, Badge, Select } from '@/components/ui';
import { Download01 } from '@untitledui/icons';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

const templates = [
  { label: 'React Component', prompt: 'Create a React component for' },
  { label: 'API Endpoint', prompt: 'Create a Next.js API route that' },
  { label: 'SQL Query', prompt: 'Write a SQL query to' },
  { label: 'Python Script', prompt: 'Write a Python script that' },
  { label: 'Bash Script', prompt: 'Write a bash script that' },
  { label: 'Regex', prompt: 'Write a regex pattern that matches' },
];

export default function CodePage() {
  const [prompt, setPrompt] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [language, setLanguage] = useState('auto');
  const [view, setView] = useState<'code' | 'preview' | 'split'>('code');
  const { user, hasKey, loading: authLoading } = useAnthropicKey();

  const isPreviewable = (code: string) => {
    return code.includes('<') && (code.includes('</') || code.includes('/>'));
  };

  const buildPreviewHtml = (code: string) => {
    // If it's already a full HTML document
    if (code.includes('<!DOCTYPE') || code.includes('<html')) return code;
    // If it's JSX/React — wrap in a basic page
    if (code.includes('export default') || code.includes('function ') || code.includes('const ')) {
      return `<!DOCTYPE html>
<html><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<script src="https://cdn.tailwindcss.com"><\/script>
<script src="https://unpkg.com/react@18/umd/react.production.min.js"><\/script>
<script src="https://unpkg.com/react-dom@18/umd/react-dom.production.min.js"><\/script>
<script src="https://unpkg.com/@babel/standalone/babel.min.js"><\/script>
<style>body{font-family:system-ui,sans-serif;margin:0}</style>
</head><body>
<div id="root"></div>
<script type="text/babel">
${code.replace(/import .+from .+;?\n?/g, '').replace(/export default /g, 'const __App__ = ')}
try { ReactDOM.createRoot(document.getElementById('root')).render(React.createElement(__App__)); } catch(e) { document.getElementById('root').innerHTML = '<pre style="color:red;padding:20px">'+e.message+'</pre>'; }
<\/script>
</body></html>`;
    }
    // Plain HTML snippet — wrap in basic page
    return `<!DOCTYPE html>
<html><head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<script src="https://cdn.tailwindcss.com"><\/script>
<style>body{font-family:system-ui,sans-serif;margin:0;padding:20px}</style>
</head><body>
${code}
</body></html>`;
  };

  const generate = async () => {
    if (!prompt.trim() || loading) return;
    if (!user) { alert('Sign in at boss.ceo/settings to generate code'); return; }
    if (!hasKey) { alert('Add your Anthropic API key at boss.ceo/settings'); return; }
    setLoading(true);
    setCode('');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session!.access_token },
        body: JSON.stringify({
          provider: 'anthropic', app: 'code',
          model: 'claude-sonnet-4-20250514', max_tokens: 8000,
          messages: [{
            role: 'user',
            content: `You are BOSS Code, a code generator by Cintrico. Generate clean, production-ready code.\n\nLanguage preference: ${language}\n\nRequest: ${prompt.trim()}\n\nRules:\n- Return ONLY the code, no explanation before or after\n- Include brief inline comments for complex logic\n- Use modern syntax and best practices\n- If it's a full file, include all necessary imports`,
          }],
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        setCode('Error: ' + (typeof data.error === 'string' ? data.error : JSON.stringify(data.error || data)));
        setLoading(false);
        return;
      }
      let result = String(data.content?.[0]?.text || 'No response');
      // Strip markdown code fences if present
      result = result.replace(/^```\w*\n?/gm, '').replace(/\n?```$/gm, '').trim();
      setCode(result);
      // Auto-switch to preview if HTML detected
      if (isPreviewable(result)) setView('preview');
    } catch (err: any) {
      setCode('Error: ' + err.message);
    }
    setLoading(false);
  };

  return (
    <div className="h-full overflow-auto">
      <AnthropicBanner user={user} hasKey={hasKey} loading={authLoading} />
      <div className="max-w-screen-xl mx-auto px-6 py-6">
        {/* Prompt */}
        <div className="bg-white border border-gray-200 rounded-xl p-1.5 mb-3">
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter' && e.metaKey) generate(); }}
            placeholder="Describe what you want to build..."
            rows={3}
            className="w-full outline-none text-[15px] px-3 py-2.5 bg-transparent resize-none"
          />
          <div className="flex items-center justify-between px-2 pt-1 pb-1 border-t border-gray-100">
            <div className="flex gap-1.5">
              <Select value={language} onChange={(e) => setLanguage(e.target.value)} className="w-36">
                <option value="auto">Auto-detect</option>
                <option value="typescript">TypeScript</option>
                <option value="python">Python</option>
                <option value="sql">SQL</option>
                <option value="bash">Bash</option>
                <option value="go">Go</option>
                <option value="rust">Rust</option>
              </Select>
            </div>
            <Button onClick={generate} isDisabled={loading || !prompt.trim()} isLoading={loading} color="primary-teal" size="sm">
              Generate
            </Button>
          </div>
        </div>

        {/* Quick templates */}
        {!code && !loading && (
          <div className="flex flex-wrap gap-1.5 mb-6">
            {templates.map((t) => (
              <Button key={t.label} onClick={() => setPrompt(t.prompt + ' ')} color="secondary" size="xs">
                {t.label}
              </Button>
            ))}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex items-center justify-center py-16 gap-3">
            <div className="w-5 h-5 border-2 border-gray-200 border-t-[#5DCAA5] rounded-full animate-spin" />
            <span className="text-sm text-gray-500">Generating code...</span>
          </div>
        )}

        {/* Output */}
        {code && !loading && (
          <div>
            {/* Header row */}
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-lg">
                {(['code', 'preview', 'split'] as const).map((v) => (
                  <button key={v} onClick={() => setView(v)}
                    className={`text-xs font-medium px-3 py-1.5 rounded-md transition-colors capitalize ${view === v ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}>
                    {v}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <Button onClick={() => navigator.clipboard.writeText(code)} color="secondary" size="xs">Copy</Button>
                <Button onClick={() => { const b = new Blob([code], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'boss-code.txt'; a.click(); }}
                  color="secondary" size="xs" iconLeading={Download01}>Download</Button>
              </div>
            </div>

            {/* Split view */}
            {view === 'split' && (
              <div className="grid grid-cols-2 gap-3">
                <pre className="bg-[#0d1117] text-[#e6edf3] rounded-xl p-5 text-sm font-mono overflow-auto max-h-[600px] leading-relaxed whitespace-pre-wrap">{code}</pre>
                <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
                  <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 border-b border-gray-200">
                    <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                    <span className="ml-2 text-[10px] text-gray-400 font-mono">preview</span>
                  </div>
                  <iframe srcDoc={buildPreviewHtml(code)} className="w-full border-none" style={{ height: '560px' }} sandbox="allow-scripts" />
                </div>
              </div>
            )}

            {/* Code view */}
            {view === 'code' && (
              <pre className="bg-[#0d1117] text-[#e6edf3] rounded-xl p-5 text-sm font-mono overflow-auto max-h-[600px] leading-relaxed whitespace-pre-wrap">{code}</pre>
            )}

            {/* Preview view */}
            {view === 'preview' && (
              <div className="border border-gray-200 rounded-xl overflow-hidden bg-white">
                <div className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-50 border-b border-gray-200">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                  <div className="w-2.5 h-2.5 rounded-full bg-green-400" />
                  <span className="ml-2 text-[10px] text-gray-400 font-mono">preview</span>
                </div>
                <iframe
                  srcDoc={buildPreviewHtml(code)}
                  className="w-full border-none"
                  style={{ height: '600px' }}
                  sandbox="allow-scripts"
                />
              </div>
            )}

            <Button onClick={() => { setCode(''); setPrompt(''); setView('code'); }} color="link-color" size="sm" className="mt-3">New generation</Button>
          </div>
        )}

        {/* Empty state */}
        {!code && !loading && !prompt && (
          <div className="text-center pt-8 text-gray-400">
            <div className="text-4xl mb-3">⚡</div>
            <div className="text-[15px] font-medium">Describe what you need, get production code</div>
            <div className="text-xs mt-1 text-gray-300">Powered by Claude · Cmd+Enter to generate</div>
          </div>
        )}
      </div>
    </div>
  );
}
