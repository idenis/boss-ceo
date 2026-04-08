'use client';

import { useState, useRef, useCallback } from 'react';

interface DomainResult {
  domain: string;
  tld: string;
  available: boolean | null;
  source: string;
}

export default function DomainsPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<DomainResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const debounceRef = useRef<NodeJS.Timeout>(null);

  const search = useCallback(async (name: string) => {
    if (!name || name.length < 2) { setResults([]); return; }
    setLoading(true);
    setResults([]);
    try {
      const res = await fetch(`/api/domains?name=${encodeURIComponent(name)}`);
      const data = await res.json();
      setResults(data.results || []);
      setTotal(data.total || 0);
    } catch {
      setResults([]);
    }
    setLoading(false);
  }, []);

  const handleInput = (val: string) => {
    setQuery(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => search(val), 500);
  };

  const available = results.filter((r) => r.available === true);
  const taken = results.filter((r) => r.available === false);
  const unknown = results.filter((r) => r.available === null);

  return (
    <div className="h-full overflow-auto">
      <div className="max-w-2xl mx-auto px-4 py-6">
        {/* Search */}
        <div className="flex rounded-xl overflow-hidden border-2 border-gray-200 bg-white focus-within:border-[#5DCAA5] transition-colors">
          <div className="px-4 py-3.5 text-gray-400 text-lg flex items-center">🌐</div>
          <input
            value={query}
            onChange={(e) => handleInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search(query)}
            placeholder="Type a domain name..."
            className="flex-1 outline-none text-[17px] font-medium py-3.5 bg-transparent"
          />
          {loading && (
            <div className="px-4 flex items-center gap-2">
              <div className="w-5 h-5 border-2 border-gray-200 border-t-[#5DCAA5] rounded-full animate-spin" />
            </div>
          )}
        </div>

        {/* Stats */}
        {results.length > 0 && (
          <div className="flex gap-3 mt-3 text-xs font-medium">
            <span className="text-green-600">✓ {available.length} available</span>
            <span className="text-red-400">✗ {taken.length} taken</span>
            {unknown.length > 0 && <span className="text-gray-400">? {unknown.length} unknown</span>}
            <span className="text-gray-300 ml-auto">{total} TLDs checked via RDAP</span>
          </div>
        )}

        {/* Available */}
        {available.length > 0 && (
          <div className="mt-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Available</div>
            {available.map((r) => (
              <div key={r.domain} className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-gray-100 hover:bg-green-50/50 transition-colors">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-[#5DCAA5]" />
                  <span className="text-[15px] font-semibold font-mono text-gray-900">{r.domain}</span>
                </div>
                <a href={`https://www.cloudflare.com/products/registrar/?domain=${r.domain}`} target="_blank" rel="noopener"
                  className="text-xs font-semibold px-3.5 py-1.5 rounded-md bg-[#5DCAA5] text-white hover:bg-[#0F8A8A] transition-colors inline-block">Get</a>
              </div>
            ))}
          </div>
        )}

        {/* Taken */}
        {taken.length > 0 && (
          <div className="mt-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Taken</div>
            {taken.map((r) => (
              <div key={r.domain} className="flex items-center justify-between px-4 py-2 bg-white border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-red-400" />
                  <span className="text-[14px] font-mono text-gray-400 line-through">{r.domain}</span>
                </div>
                <span className="text-xs text-gray-300">{r.source}</span>
              </div>
            ))}
          </div>
        )}

        {/* Unknown */}
        {unknown.length > 0 && !loading && (
          <div className="mt-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Could not verify</div>
            {unknown.map((r) => (
              <div key={r.domain} className="flex items-center justify-between px-4 py-2 bg-white border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-2 h-2 rounded-full bg-gray-300" />
                  <span className="text-[14px] font-mono text-gray-400">{r.domain}</span>
                </div>
                <span className="text-xs text-gray-300">{r.source}</span>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!query && (
          <div className="text-center pt-12 text-gray-400">
            <div className="text-5xl mb-3">🌐</div>
            <div className="text-[15px] font-medium">Search 35+ TLDs instantly</div>
            <div className="text-[13px] mt-1 text-gray-300">Real-time RDAP checks — no sign-in needed</div>
            <div className="flex gap-1.5 justify-center flex-wrap mt-4">
              {['cintrico', 'bosshq', 'agentflow', 'studioai', 'nextera'].map((s) => (
                <button key={s} onClick={() => { setQuery(s); search(s); }}
                  className="text-[13px] px-3.5 py-1.5 rounded-lg border border-gray-200 bg-white font-mono text-gray-500 hover:border-[#5DCAA5] transition-colors">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
