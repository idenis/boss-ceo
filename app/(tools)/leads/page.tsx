'use client';

import { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAnthropicKey } from '@/lib/use-anthropic-key';
import { AnthropicBanner } from '@/lib/anthropic-banner';
import { Button } from '@/components/ui';
import { Badge } from '@/components/ui';
import { Avatar } from '@/components/ui';
import { FeaturedIcon } from '@/components/ui';
import { Save01, Download01, Mail01, Globe01, Users01, Target01, RefreshCw01 } from '@untitledui/icons';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;

interface Lead {
  name: string;
  title: string;
  company: string;
  email?: string;
  linkedin?: string;
  phone?: string;
  location?: string;
}

interface CompanyInfo {
  name: string;
  description: string;
  industry: string;
  size: string;
  website: string;
  founded?: string;
  headquarters?: string;
  leads: Lead[];
  competitors?: string[];
}

export default function LeadsPage() {
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<CompanyInfo | null>(null);
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState<CompanyInfo[]>([]);
  const { user, hasKey, loading: authLoading } = useAnthropicKey();

  const search = async () => {
    if (!query.trim() || loading) return;
    if (!user) { alert('Sign in at boss.ceo/settings to use Leads'); return; }
    if (!hasKey) { alert('Add your Anthropic API key at boss.ceo/settings'); return; }
    setLoading(true);
    setResult(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(SB_URL + '/functions/v1/boss-proxy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session!.access_token },
        body: JSON.stringify({
          provider: 'anthropic', app: 'leads',
          model: 'claude-sonnet-4-20250514', max_tokens: 3000,
          tools: [{ type: 'web_search_20250305', name: 'web_search' }],
          messages: [{
            role: 'user',
            content: `You are BOSS Leads, a B2B intelligence tool by Cintrico. Research this company/query and find key contacts.

Query: "${query.trim()}"

Use web search to find real, current information. Return ONLY a JSON object:
{
  "name": "Company Name",
  "description": "What they do (1-2 sentences)",
  "industry": "Industry",
  "size": "Employee count range",
  "website": "URL",
  "founded": "Year",
  "headquarters": "City, State",
  "leads": [
    {
      "name": "Full Name",
      "title": "Job Title",
      "company": "Company Name",
      "email": "Likely email pattern (firstname@domain.com)",
      "linkedin": "LinkedIn URL if found",
      "location": "City"
    }
  ],
  "competitors": ["Competitor 1", "Competitor 2", "Competitor 3"]
}

Find 5-10 key decision makers (C-suite, VPs, Directors). Include real names from LinkedIn/company pages. For emails, use the company's email pattern (firstname@domain.com or first.last@domain.com). Return ONLY valid JSON.`,
          }],
        }),
      });
      const data = await res.json();
      let text = '';
      if (data.content) {
        for (const block of data.content) {
          if (block.type === 'text') text += block.text;
        }
      }
      if (!res.ok || data.error) {
        const msg = typeof data.error === 'string' ? data.error : JSON.stringify(data.error || data);
        alert('Error: ' + msg);
        setLoading(false);
        return;
      }

      // Parse JSON from response
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        setResult(parsed);
      } else {
        setResult({ name: query, description: text, industry: '', size: '', website: '', leads: [], competitors: [] });
      }
    } catch (err: any) {
      alert('Error: ' + err.message);
    }
    setLoading(false);
  };

  const saveResult = () => {
    if (result) setSaved((prev) => [result, ...prev]);
  };

  const exportCSV = (leads: Lead[]) => {
    const header = 'Name,Title,Company,Email,LinkedIn,Location\n';
    const rows = leads.map((l) => `"${l.name}","${l.title}","${l.company}","${l.email || ''}","${l.linkedin || ''}","${l.location || ''}"`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `boss-leads-${result?.name || 'export'}.csv`;
    a.click();
  };

  const suggestions = [
    'Stripe key decision makers',
    'Cloudflare leadership team',
    'Series A startups in Austin TX',
    'Marketing agencies in Miami',
    'CTOs at fintech companies in NYC',
  ];

  return (
    <div className="h-full overflow-auto">
      <AnthropicBanner user={user} hasKey={hasKey} loading={authLoading} />
      <div className="max-w-6xl mx-auto px-6 py-6">
        {/* Search */}
        <div className="flex gap-2 bg-white rounded-xl border border-gray-200 p-1.5 shadow-sm mb-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && search()}
            placeholder="Company name, industry, or search query..."
            className="flex-1 outline-none text-[15px] px-3 py-2.5 bg-transparent text-gray-900 placeholder:text-gray-400"
          />
          <Button
            color="primary"
            size="md"
            onClick={search}
            isDisabled={loading}
            isLoading={loading}
            iconLeading={Target01}
          >
            {loading ? 'Researching...' : 'Find Leads'}
          </Button>
        </div>

        {/* Suggestions */}
        {!result && !loading && (
          <div className="flex flex-wrap gap-1.5 mb-6">
            {suggestions.map((s) => (
              <button
                key={s}
                onClick={() => { setQuery(s); }}
                className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-500 hover:border-[#0F8A8A] hover:text-[#0F8A8A] transition-colors"
              >
                {s}
              </button>
            ))}
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div className="flex flex-col items-center py-16 gap-3">
            <div className="w-6 h-6 border-2 border-gray-200 border-t-[#0F8A8A] rounded-full animate-spin" />
            <span className="text-sm text-gray-500">Searching the web for contacts...</span>
            <div className="flex gap-1.5 mt-2">
              {[
                { label: 'Searching', active: true },
                { label: 'Finding contacts', active: false },
                { label: 'Building profiles', active: false },
              ].map(({ label, active }) => (
                <Badge key={label} color={active ? 'brand' : 'gray'} size="sm">{label}</Badge>
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        {result && !loading && (
          <div>
            {/* Company card */}
            <div className="bg-white border border-gray-200 rounded-xl p-5 mb-4">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <h2 className="text-lg font-bold tracking-tight">{result.name}</h2>
                  <p className="text-sm text-gray-500">{result.description}</p>
                </div>
                <div className="flex gap-1.5">
                  <Button size="xs" color="secondary" iconLeading={Save01} onClick={saveResult}>Save</Button>
                  <Button size="xs" color="primary-teal" iconLeading={Download01} onClick={() => exportCSV(result.leads)}>CSV</Button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2 text-xs">
                {result.industry && <Badge color="gray" size="sm">{result.industry}</Badge>}
                {result.size && (
                  <Badge color="teal" size="sm">
                    <Users01 className="size-3 mr-1" />
                    {result.size}
                  </Badge>
                )}
                {result.headquarters && <Badge color="gray" size="sm">{result.headquarters}</Badge>}
                {result.founded && <Badge color="gray" size="sm">{result.founded}</Badge>}
                {result.website && (
                  <a
                    href={result.website.startsWith('http') ? result.website : 'https://' + result.website}
                    target="_blank"
                    rel="noopener"
                    className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-700 text-xs font-medium"
                  >
                    <Globe01 className="size-3" />
                    {result.website}
                  </a>
                )}
              </div>
            </div>

            {/* Leads table */}
            {result.leads.length > 0 && (
              <div className="mb-4">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Key Contacts ({result.leads.length})</div>
                <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                  {result.leads.map((lead, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar
                          initials={lead.name.split(' ').map((n) => n[0]).join('').slice(0, 2)}
                          size="md"
                        />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{lead.name}</div>
                          <div className="text-xs text-gray-400 truncate">{lead.title}</div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 ml-3">
                        {lead.email && (
                          <Button
                            size="xs"
                            color="secondary"
                            iconLeading={Mail01}
                            onClick={() => navigator.clipboard.writeText(lead.email!)}
                            title={lead.email}
                          >
                            {lead.email?.split('@')[0]}...
                          </Button>
                        )}
                        {lead.linkedin && (
                          <Button
                            size="xs"
                            color="secondary"
                            href={lead.linkedin}
                          >
                            in
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Competitors */}
            {result.competitors && result.competitors.length > 0 && (
              <div className="mb-4">
                <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Competitors</div>
                <div className="flex flex-wrap gap-1.5">
                  {result.competitors.map((c) => (
                    <button
                    key={c}
                    onClick={() => { setQuery(c + ' key decision makers'); }}
                    className="text-xs px-3 py-1.5 rounded-lg border border-gray-200 bg-white text-gray-600 hover:border-[#0F8A8A] transition-colors"
                  >
                    {c} →
                  </button>
                  ))}
                </div>
              </div>
            )}

            <Button color="tertiary" size="sm" iconLeading={RefreshCw01} onClick={() => { setResult(null); setQuery(''); }}>
              New search
            </Button>
          </div>
        )}

        {/* Saved */}
        {saved.length > 0 && !result && !loading && (
          <div className="mt-6">
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">Saved ({saved.length})</div>
            {saved.map((s, i) => (
              <div key={i} className="flex items-center justify-between bg-white border border-gray-200 rounded-lg px-4 py-3 mb-2">
                <div>
                  <div className="text-sm font-semibold">{s.name}</div>
                  <div className="text-xs text-gray-400">{s.leads.length} contacts · {s.industry}</div>
                </div>
                <Button size="xs" color="link-color" iconLeading={Download01} onClick={() => exportCSV(s.leads)}>Export CSV</Button>
              </div>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!result && !loading && !query && saved.length === 0 && (
          <div className="text-center pt-8 text-gray-400">
            <div className="flex justify-center mb-3">
              <FeaturedIcon icon={Target01} color="teal" size="md" theme="light" />
            </div>
            <div className="text-[15px] font-medium">Find decision makers at any company</div>
            <div className="text-xs mt-1 text-gray-300">AI-powered prospecting with web search · Export to CSV</div>
          </div>
        )}
      </div>
    </div>
  );
}
