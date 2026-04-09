'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { getAllPrices, getCheapest } from '@/lib/domains/pricing';

interface DomainResult {
  domain: string;
  tld: string;
  available: boolean | null;
  source: string;
  manualOverride?: boolean; // user marked as taken/available
}

interface SearchHistory {
  query: string;
  timestamp: string;
  availableCount: number;
  takenCount: number;
  results: DomainResult[];
}

export default function DomainsPage() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<DomainResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [history, setHistory] = useState<SearchHistory[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const debounceRef = useRef<NodeJS.Timeout>(null);

  // Load history
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const h = localStorage.getItem('boss_domain_history');
    if (h) setHistory(JSON.parse(h));
  }, []);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    localStorage.setItem('boss_domain_history', JSON.stringify(history));
  }, [history]);

  const search = useCallback(async (name: string) => {
    if (!name || name.length < 2) { setResults([]); return; }
    setLoading(true);
    setResults([]);
    try {
      const res = await fetch(`/api/domains?name=${encodeURIComponent(name)}`);
      const data = await res.json();
      const r = data.results || [];
      setResults(r);
      setTotal(data.total || 0);

      // Save to history
      setHistory(prev => [{
        query: name,
        timestamp: new Date().toISOString(),
        availableCount: r.filter((d: DomainResult) => d.available === true).length,
        takenCount: r.filter((d: DomainResult) => d.available === false).length,
        results: r,
      }, ...prev.filter(h => h.query !== name)].slice(0, 20));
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

  // Manual override — mark domain as taken or available
  const overrideDomain = (domain: string, available: boolean) => {
    setResults(prev => prev.map(r => r.domain === domain ? { ...r, available, manualOverride: true, source: 'manual' } : r));
  };

  const loadFromHistory = (h: SearchHistory) => {
    setQuery(h.query);
    setResults(h.results);
    setTotal(h.results.length);
    setShowHistory(false);
  };

  const clearHistory = () => { setHistory([]); };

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
            <div className="px-4 flex items-center">
              <div className="w-5 h-5 border-2 border-gray-200 border-t-[#5DCAA5] rounded-full animate-spin" />
            </div>
          )}
          <button onClick={() => setShowHistory(!showHistory)}
            className="px-3 text-gray-300 hover:text-gray-500 text-sm">
            {showHistory ? '✕' : `📋 ${history.length}`}
          </button>
        </div>

        {/* Stats */}
        {results.length > 0 && (
          <div className="flex gap-3 mt-3 text-xs font-medium">
            <span className="text-green-600">✓ {available.length} available</span>
            <span className="text-red-400">✗ {taken.length} taken</span>
            {unknown.length > 0 && <span className="text-gray-400">? {unknown.length} unknown</span>}
            <span className="text-gray-300 ml-auto">{total} TLDs · RDAP + DNS verified</span>
          </div>
        )}

        {/* History panel */}
        {showHistory && (
          <div className="mt-3 bg-white border border-gray-200 rounded-xl p-4" style={{ animation: 'slideDown 0.2s var(--ease-out)' }}>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase">Search History ({history.length})</span>
              {history.length > 0 && <button onClick={clearHistory} className="text-[10px] text-red-400 hover:text-red-600">Clear all</button>}
            </div>
            {history.length === 0 ? (
              <div className="text-xs text-gray-400 text-center py-4">No search history yet</div>
            ) : (
              <div className="space-y-1 max-h-[200px] overflow-auto">
                {history.map((h, i) => (
                  <button key={i} onClick={() => loadFromHistory(h)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-lg hover:bg-gray-50 text-left transition-colors">
                    <div>
                      <span className="text-sm font-semibold font-mono">{h.query}</span>
                      <span className="text-[10px] text-gray-400 ml-2">{new Date(h.timestamp).toLocaleDateString()}</span>
                    </div>
                    <div className="flex gap-2 text-[10px]">
                      <span className="text-green-600">✓{h.availableCount}</span>
                      <span className="text-red-400">✗{h.takenCount}</span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Available */}
        {available.length > 0 && (
          <div className="mt-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Available ({available.length})</div>
            {available.map((r) => {
              const prices = getAllPrices(r.tld, r.domain);
              const best = prices[0];
              return (
                <div key={r.domain} className="bg-white border-b border-gray-100 hover:bg-green-50/30 transition-colors">
                  <div className="flex items-center justify-between px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-[#5DCAA5]" />
                      <span className="text-[15px] font-semibold font-mono text-gray-900">{r.domain}</span>
                      {r.manualOverride && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-600">manual</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      {best && <span className="text-xs font-semibold text-[#0F8A8A]">from ${best.price}/yr</span>}
                      <button onClick={() => overrideDomain(r.domain, false)}
                        className="text-[10px] text-gray-300 hover:text-red-400 px-1 py-0.5 rounded" title="Mark as taken">✗</button>
                      <a href={best?.url || `https://www.cloudflare.com/products/registrar/?domain=${r.domain}`} target="_blank" rel="noopener"
                        className="text-xs font-semibold px-3 py-1.5 rounded-md bg-[#5DCAA5] text-white hover:bg-[#0F8A8A] transition-colors">
                        Get →
                      </a>
                    </div>
                  </div>
                  {/* Price comparison — all registrars sorted by price */}
                  {prices.length > 0 && (
                    <div className="flex gap-1 px-4 pb-2 -mt-1 flex-wrap">
                      {prices.map((p, i) => (
                        <a key={p.registrar} href={p.url} target="_blank" rel="noopener"
                          className={`text-[9px] px-1.5 py-0.5 rounded transition-colors ${i === 0 ? 'bg-[#5DCAA5]/10 text-[#0F8A8A] font-semibold' : 'bg-gray-50 text-gray-400 hover:bg-gray-100'}`}>
                          {p.key} ${p.price}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Taken */}
        {taken.length > 0 && (
          <div className="mt-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Taken ({taken.length})</div>
            {taken.map((r) => (
              <div key={r.domain} className="flex items-center justify-between px-4 py-2.5 bg-white border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                  <span className="text-[14px] font-mono text-gray-400 line-through">{r.domain}</span>
                  {r.manualOverride && <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-600">manual</span>}
                  {r.source === 'dns-override' && <span className="text-[9px] px-1.5 py-0.5 rounded bg-blue-50 text-blue-500">dns verified</span>}
                  <span className="text-[9px] text-gray-300">{r.source}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => overrideDomain(r.domain, true)}
                    className="text-[10px] text-gray-300 hover:text-green-500 px-1.5 py-0.5 rounded border border-transparent hover:border-green-200" title="Mark as available">
                    ✓
                  </button>
                  <a href={`https://who.is/whois/${r.domain}`} target="_blank" rel="noopener"
                    className="text-[10px] text-gray-400 px-2 py-1 rounded border border-gray-200 hover:bg-gray-50">
                    WHOIS
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Unknown */}
        {unknown.length > 0 && !loading && (
          <div className="mt-4">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Could not verify ({unknown.length})</div>
            {unknown.map((r) => (
              <div key={r.domain} className="flex items-center justify-between px-4 py-2 bg-white border-b border-gray-100">
                <div className="flex items-center gap-2.5">
                  <div className="w-2.5 h-2.5 rounded-full bg-gray-300" />
                  <span className="text-[14px] font-mono text-gray-400">{r.domain}</span>
                  <span className="text-[9px] text-gray-300">{r.source}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button onClick={() => overrideDomain(r.domain, true)}
                    className="text-[10px] text-green-500 px-1.5 py-0.5 rounded border border-green-200 hover:bg-green-50" title="Mark as available">✓</button>
                  <button onClick={() => overrideDomain(r.domain, false)}
                    className="text-[10px] text-red-400 px-1.5 py-0.5 rounded border border-red-200 hover:bg-red-50" title="Mark as taken">✗</button>
                  <a href={`https://who.is/whois/${r.domain}`} target="_blank" rel="noopener"
                    className="text-[10px] text-gray-400 px-2 py-1 rounded border border-gray-200 hover:bg-gray-50">
                    WHOIS
                  </a>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Upgrade nudge after 5+ searches */}
        {history.length >= 5 && results.length > 0 && (
          <div className="mt-6 bg-gradient-to-r from-[#5DCAA5]/5 to-[#6B5CE7]/5 border border-[#5DCAA5]/10 rounded-xl p-4 text-center">
            <div className="text-sm font-semibold mb-1">Looking for the perfect domain?</div>
            <div className="text-xs text-gray-500 mb-3">BOSS Enterprise on Cintrico includes bulk domain checking, WHOIS monitoring, auto-renewal alerts, and domain portfolio management.</div>
            <a href="https://cintrico.com" target="_blank" rel="noopener"
              className="text-xs font-semibold text-white bg-[#5DCAA5] px-4 py-1.5 rounded-lg hover:bg-[#0F8A8A] transition-colors inline-block">
              Explore Enterprise →
            </a>
          </div>
        )}

        {/* Empty state */}
        {!query && !showHistory && (
          <div className="text-center pt-12 text-gray-400">
            <div className="text-5xl mb-3">🌐</div>
            <div className="text-[15px] font-medium">Search domains instantly</div>
            <div className="text-[13px] mt-1 text-gray-300">RDAP + DNS verification · 200+ TLDs</div>
            <div className="flex gap-1.5 justify-center flex-wrap mt-4">
              {['cintrico', 'bosshq', 'agentflow', 'studioai', 'nextera'].map((s) => (
                <button key={s} onClick={() => { setQuery(s); search(s); }}
                  className="text-[13px] px-3.5 py-1.5 rounded-lg border border-gray-200 bg-white font-mono text-gray-500 hover:border-[#5DCAA5] transition-colors">
                  {s}
                </button>
              ))}
            </div>
            {history.length > 0 && (
              <button onClick={() => setShowHistory(true)} className="text-xs text-[#5DCAA5] mt-4 hover:underline">
                📋 View {history.length} previous searches
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
