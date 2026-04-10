'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Button } from '@/components/ui/button';
import { Badge, BadgeWithDot } from '@/components/ui/badge';
import { FeaturedIcon } from '@/components/ui/featured-icon';
import { Input } from '@/components/ui/input';
import {
  Edit01,
  SearchLg,
  Globe01,
  Camera01,
  Microphone01,
  Zap,
  Target01,
  File05,
  QrCode01,
  ClockStopwatch,
  CodeBrowser,
  Image01,
  BarChart01,
  FilePlus01,
  PresentationChart01,
  BookClosed,
  CheckSquare,
  VideoRecorder,
  Globe04,
  Users01,
  XClose as X,
  Package,
  BracketsCheck,
  UserCheck01,
  Announcement01,
} from '@untitledui/icons';
import type { FC, HTMLAttributes } from 'react';

// ── Icon map for tool cards ──────────────────────────────────────────────────
type IconFC = FC<HTMLAttributes<SVGElement>>;

const TOOL_ICONS: Record<string, { Icon: IconFC; color: FeaturedIconColorKey }> = {
  '/draw':          { Icon: Edit01,             color: 'teal' },
  '/research':      { Icon: SearchLg,           color: 'purple' },
  '/domains':       { Icon: Globe01,            color: 'amber' },
  '/capture':       { Icon: Camera01,           color: 'pink' },
  '/scribe':        { Icon: Microphone01,       color: 'teal' },
  '/calc':          { Icon: CalcIcon,           color: 'purple' },
  '/code':          { Icon: CodeBrowser,        color: 'amber' },
  '/leads':         { Icon: Target01,           color: 'coral' },
  '/notes':         { Icon: File05,             color: 'brand' },
  '/qr':            { Icon: QrCode01,           color: 'pink' },
  '/timer':         { Icon: ClockStopwatch,     color: 'coral' },
  '/diff':          { Icon: BracketsCheck,      color: 'purple' },
  '/image':         { Icon: Image01,            color: 'teal' },
  '/csv':           { Icon: BarChart01,         color: 'amber' },
  '/pdf':           { Icon: FilePlus01,         color: 'coral' },
  '/office':        { Icon: PresentationChart01,color: 'blue' },
  '/linkedin-intel':{ Icon: LinkedInIcon,       color: 'blue' },
  '/video':         { Icon: VideoRecorder,      color: 'purple' },
};

const INTERNAL_ICONS: Record<string, { Icon: IconFC; color: FeaturedIconColorKey }> = {
  '/repos':   { Icon: Package,        color: 'brand' },
  '/prompts': { Icon: BracketsCheck,  color: 'purple' },
};

const COMING_ICONS: Array<{ Icon: IconFC; color: FeaturedIconColorKey }> = [
  { Icon: PresentationChart01, color: 'coral' },
  { Icon: BookClosed,          color: 'brand' },
  { Icon: CheckSquare,         color: 'purple' },
  { Icon: DollarIcon,          color: 'amber' },
  { Icon: VideoRecorder,       color: 'blue' },
  { Icon: Globe04,             color: 'pink' },
  { Icon: Users01,             color: 'blue' },
  { Icon: X,                   color: 'blue' },
];

// ── Inline SVG stubs for icons not in @untitledui/icons ─────────────────────
function LinkedInIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2zm2-3a2 2 0 100-4 2 2 0 000 4z" />
    </svg>
  );
}

function CalcIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
      <rect x="4" y="2" width="16" height="20" rx="2" />
      <line x1="8" y1="6" x2="16" y2="6" />
      <circle cx="8" cy="10" r="1" fill="currentColor" />
      <circle cx="12" cy="10" r="1" fill="currentColor" />
      <circle cx="16" cy="10" r="1" fill="currentColor" />
      <circle cx="8" cy="14" r="1" fill="currentColor" />
      <circle cx="12" cy="14" r="1" fill="currentColor" />
      <circle cx="16" cy="14" r="1" fill="currentColor" />
      <rect x="8" y="17" width="8" height="2" rx="0.5" fill="currentColor" />
    </svg>
  );
}

function DollarIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className={className}>
      <line x1="12" y1="1" x2="12" y2="23" />
      <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
    </svg>
  );
}

type FeaturedIconColorKey = 'brand' | 'teal' | 'gray' | 'error' | 'warning' | 'success' | 'purple' | 'blue' | 'pink' | 'orange' | 'amber' | 'coral';

// ── Tool data ────────────────────────────────────────────────────────────────
type ToolCategory = 'design' | 'research' | 'media' | 'productivity' | 'dev' | 'business' | 'data';

const tools: { href: string; name: string; desc: string; category: ToolCategory }[] = [
  { href: '/draw',          name: 'BOSS Draw',         desc: 'Diagramming and whiteboarding. Architecture, UML, BPMN, ERD, org charts.', category: 'design' },
  { href: '/research',      name: 'BOSS Research',     desc: 'AI-powered search with cited sources. Deep research across 10+ sources.', category: 'research' },
  { href: '/domains',       name: 'BOSS Domains',      desc: 'Real-time domain availability. 200+ TLDs checked via RDAP instantly.', category: 'business' },
  { href: '/capture',       name: 'BOSS Capture',      desc: 'Screen + camera recording. Mic support. Download instantly. 100% browser.', category: 'media' },
  { href: '/scribe',        name: 'BOSS Scribe',       desc: 'Live speech-to-text transcription. 12 languages. 100% private.', category: 'media' },
  { href: '/calc',          name: 'BOSS Calc',         desc: 'Calculator, JSON formatter, color picker, base converter, unit converter.', category: 'productivity' },
  { href: '/code',          name: 'BOSS Code',         desc: 'AI code generator with live preview. Describe it, get production code.', category: 'dev' },
  { href: '/leads',         name: 'BOSS Leads',        desc: 'Find decision makers at any company. AI prospecting with CSV export.', category: 'business' },
  { href: '/notes',         name: 'BOSS Notes',        desc: 'Markdown editor with live preview. Sidebar, download .md files.', category: 'productivity' },
  { href: '/qr',            name: 'BOSS QR',           desc: 'Generate QR codes from any text or URL. Custom colors and sizes.', category: 'productivity' },
  { href: '/timer',         name: 'BOSS Timer',        desc: 'Pomodoro focus timer, stopwatch, countdown. Desktop notifications.', category: 'productivity' },
  { href: '/diff',          name: 'BOSS Diff',         desc: 'Compare two texts side-by-side. See additions, removals, changes.', category: 'dev' },
  { href: '/image',         name: 'BOSS Image',        desc: 'Resize, compress, convert images. Drag-drop. JPEG, PNG, WebP.', category: 'media' },
  { href: '/csv',           name: 'BOSS CSV',          desc: 'Paste CSV, view as spreadsheet, edit cells, sort, search, export.', category: 'data' },
  { href: '/pdf',           name: 'BOSS PDF',          desc: 'View PDFs in browser. Combine images into PDF. No upload.', category: 'productivity' },
  { href: '/office',        name: 'BOSS Office',       desc: 'Full office suite. Docs, Sheets, Slides. MS Office compatible.', category: 'productivity' },
  { href: '/linkedin-intel',name: 'LinkedIn Intel',    desc: 'AI-powered LinkedIn content discovery, sentiment analysis, competitive intelligence, and lead generation.', category: 'research' },
  { href: '/video',         name: 'BOSS Videos',       desc: 'AI video production. Explainers, animations, trailers, demos. 11 pipelines, 49 tools. From $0.', category: 'media' },
  { href: '/social',        name: 'BOSS Social',       desc: 'Schedule and auto-post to LinkedIn, X, Instagram, TikTok, Facebook from one place. AI content optimization.', category: 'business' },
];

const internalTools: { href: string; name: string; desc: string; category: ToolCategory }[] = [
  { href: '/repos',   name: 'BOSS Repos',   desc: 'GitHub repo tracker. Catalog, evaluate, fork with naming convention.', category: 'dev' },
  { href: '/prompts', name: 'BOSS Prompts', desc: 'Prompt composer, enhancer, test lab, and factory.', category: 'dev' },
];

const CATEGORY_TABS: { key: ToolCategory | 'all'; label: string }[] = [
  { key: 'all',          label: 'All' },
  { key: 'productivity', label: 'Productivity' },
  { key: 'media',        label: 'Media' },
  { key: 'research',     label: 'Research' },
  { key: 'business',     label: 'Business' },
  { key: 'design',       label: 'Design' },
  { key: 'dev',          label: 'Dev' },
  { key: 'data',         label: 'Data' },
];

const coming = [
  { name: 'BOSS Slides',    desc: 'AI presentation generator. 38 themes. PPTX export.' },
  { name: 'BOSS Books',     desc: 'Full double-entry accounting. Invoices, expenses, P&L.' },
  { name: 'BOSS Projects',  desc: 'Kanban boards, Gantt charts, sprints.' },
  { name: 'BOSS Pipeline',  desc: 'Deal management. Revenue forecasting. Close faster.' },
  { name: 'BOSS Livestream',desc: 'Self-hosted live streaming. Your audience, your data.' },
  { name: 'BOSS Translate', desc: 'AI-powered translation. 50+ languages. Document support.' },
  { name: 'Facebook Intel', desc: 'AI-powered Facebook content discovery and audience intelligence.' },
  { name: 'X/Twitter Intel',desc: 'AI-powered X/Twitter trend analysis and conversation intelligence.' },
];

export default function HomePage() {
  const [query, setQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState<ToolCategory | 'all'>('all');

  // Filter tools by search + category (memoized)
  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tools.filter(t => {
      const matchesCategory = activeCategory === 'all' || t.category === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q);
    });
  }, [query, activeCategory]);

  const filteredInternal = useMemo(() => {
    const q = query.trim().toLowerCase();
    return internalTools.filter(t => {
      const matchesCategory = activeCategory === 'all' || t.category === activeCategory;
      if (!matchesCategory) return false;
      if (!q) return true;
      return t.name.toLowerCase().includes(q) || t.desc.toLowerCase().includes(q);
    });
  }, [query, activeCategory]);

  return (
    <div className="min-h-screen">
      <Navbar />

      {/* ── Hero with animated gradient mesh ──────────────── */}
      <section className="relative pt-28 md:pt-36 pb-20 px-4 text-center overflow-hidden">
        {/* Animated gradient mesh background */}
        <div className="hero-mesh">
          <div className="hero-mesh-third" />
        </div>
        {/* Subtle dot grid overlay on top of mesh */}
        <div className="absolute inset-0 opacity-20 pointer-events-none" style={{ backgroundImage: 'radial-gradient(circle, #C8C8C0 0.8px, transparent 0.8px)', backgroundSize: '32px 32px' }} />

        <div className="relative z-10 max-w-3xl mx-auto">
          <div className="flex flex-col items-center gap-3 mb-8">
            <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-12 spin-slow" />
            <div className="flex items-center gap-2">
              <img src="https://cintrico.com/cintrico-wordmark.png" alt="" className="h-5 opacity-80" />
              <span className="text-xl font-bold tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
            </div>
          </div>
          <h1 className="text-4xl md:text-6xl font-semibold tracking-tight leading-[1.05] mb-5">
            Intelligence by design.<br /><span className="text-[#0F8A8A]">Agile in nature.</span>
          </h1>
          <p className="text-lg text-gray-500 leading-relaxed max-w-xl mx-auto mb-8">
            Free AI-powered tools for your business. Diagramming, research, domain search, and more. No credit card, no vendor lock-in.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <Button href="/draw" color="primary" size="lg">
              Get Started Free
            </Button>
            <Button href="https://cintrico.com" color="secondary" size="lg">
              Enterprise Platform
            </Button>
          </div>
        </div>
      </section>

      {/* ── Search + Category Tabs ─────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 -mt-6 mb-6">
        <div className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
          {/* Search bar */}
          <div className="mb-3">
            <Input
              type="text"
              placeholder={`Search ${tools.length + internalTools.length} tools...`}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          {/* Category tabs */}
          <div className="flex flex-wrap gap-1.5">
            {CATEGORY_TABS.map(cat => {
              const isActive = activeCategory === cat.key;
              const count = cat.key === 'all'
                ? tools.length + internalTools.length
                : [...tools, ...internalTools].filter(t => t.category === cat.key).length;
              return (
                <button
                  key={cat.key}
                  onClick={() => setActiveCategory(cat.key)}
                  className={`text-xs font-semibold px-3 py-1.5 rounded-full transition-all ${
                    isActive
                      ? 'bg-[#0F8A8A] text-white shadow-sm'
                      : 'bg-gray-50 text-gray-500 hover:bg-gray-100 hover:text-gray-700 border border-gray-200'
                  }`}
                >
                  {cat.label}
                  <span className={`ml-1.5 text-[10px] font-bold ${isActive ? 'text-white/80' : 'text-gray-400'}`}>
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── Live Tools ───────────────────────────────────── */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 pb-8">
        <div className="text-[11px] font-bold uppercase tracking-[1.5px] text-gray-400 mb-4 flex items-center gap-2 after:content-[''] after:flex-1 after:h-px after:bg-gray-200">
          Platform Tools — {filteredTools.length}{query || activeCategory !== 'all' ? ` / ${tools.length}` : ''} Live
        </div>
        {filteredTools.length === 0 && filteredInternal.length === 0 ? (
          <div className="text-center py-16 text-gray-400">
            <div className="text-4xl mb-3">🔍</div>
            <div className="text-sm font-medium">No tools match &quot;{query}&quot;</div>
            <button onClick={() => { setQuery(''); setActiveCategory('all'); }}
              className="text-xs text-[#0F8A8A] hover:underline mt-2">Clear filters</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-6 gap-3 mb-10">
            {filteredTools.map((t, i) => {
              const iconData = TOOL_ICONS[t.href] || { Icon: Zap as IconFC, color: 'teal' as FeaturedIconColorKey };
              return (
                <Link
                  key={t.href}
                  href={t.href}
                  className="tool-card group bg-white border border-gray-200 rounded-xl p-5 hover-lift hover:border-[#5DCAA5]"
                  style={{ animation: `fadeUp 0.4s var(--ease-out) ${i * 0.04}s both` }}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="tool-card-icon">
                      <FeaturedIcon
                        icon={iconData.Icon}
                        color={iconData.color as any}
                        size="md"
                        theme="light"
                      />
                    </div>
                    <BadgeWithDot color="teal" size="sm">live</BadgeWithDot>
                  </div>
                  <div className="font-semibold text-[15px] tracking-tight mb-1">{t.name}</div>
                  <div className="text-xs text-gray-400 leading-relaxed">{t.desc}</div>
                  <div className="font-mono text-[11px] text-[#0F8A8A] mt-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                    boss.ceo{t.href}
                  </div>
                </Link>
              );
            })}
          </div>
        )}

        {/* ── Internal Tools ───────────────────────────────── */}
        {filteredInternal.length > 0 && (
          <>
            <div className="text-[11px] font-bold uppercase tracking-[1.5px] text-gray-400 mb-4 flex items-center gap-2 after:content-[''] after:flex-1 after:h-px after:bg-gray-200">
              Internal Tools
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-10">
              {filteredInternal.map((t, i) => {
                const iconData = INTERNAL_ICONS[t.href] || { Icon: Zap as IconFC, color: 'purple' as FeaturedIconColorKey };
                return (
                  <Link
                    key={t.href}
                    href={t.href}
                    className="tool-card group bg-white border border-gray-200 rounded-xl p-5 hover-lift hover:border-[#6B5CE7]"
                    style={{ animation: `fadeUp 0.4s var(--ease-out) ${i * 0.05}s both` }}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="tool-card-icon">
                        <FeaturedIcon
                          icon={iconData.Icon}
                          color={iconData.color as any}
                          size="md"
                          theme="light"
                        />
                      </div>
                      <Badge color="violet" size="sm">internal</Badge>
                    </div>
                    <div className="font-semibold text-[15px] tracking-tight mb-1">{t.name}</div>
                    <div className="text-xs text-gray-400 leading-relaxed">{t.desc}</div>
                    <div className="font-mono text-[11px] text-[#6B5CE7] mt-2.5 opacity-0 group-hover:opacity-100 transition-opacity">
                      boss.ceo{t.href}
                    </div>
                  </Link>
                );
              })}
            </div>
          </>
        )}

        {/* ── Coming Soon ──────────────────────────────────── */}
        <div className="text-[11px] font-bold uppercase tracking-[1.5px] text-gray-400 mb-4 flex items-center gap-2 after:content-[''] after:flex-1 after:h-px after:bg-gray-200">
          Coming Soon
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-3 mb-10">
          {coming.map((t, i) => {
            const iconData = COMING_ICONS[i] || { Icon: Zap as IconFC, color: 'gray' as FeaturedIconColorKey };
            return (
              <div key={t.name} className="bg-white border border-gray-200 rounded-xl p-4 opacity-60">
                <div className="flex items-center justify-between mb-2">
                  <FeaturedIcon
                    icon={iconData.Icon}
                    color={iconData.color as any}
                    size="sm"
                    theme="light"
                  />
                  <Badge color="gray" size="sm">soon</Badge>
                </div>
                <div className="font-semibold text-sm tracking-tight mb-1">{t.name}</div>
                <div className="text-[11px] text-gray-400 leading-relaxed">{t.desc}</div>
              </div>
            );
          })}
        </div>
      </section>

      <Footer />
    </div>
  );
}
