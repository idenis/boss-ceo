import Link from 'next/link';

const tools = [
  { href: '/draw', name: 'BOSS Draw', desc: 'Diagramming and whiteboarding. Architecture, UML, BPMN, ERD, org charts.', icon: '✏️', color: 'bg-[#5DCAA5]/10' },
  { href: '/research', name: 'BOSS Research', desc: 'AI-powered search with cited sources. Deep research across 10+ sources.', icon: '🔍', color: 'bg-[#6B5CE7]/10' },
  { href: '/domains', name: 'BOSS Domains', desc: 'Real-time domain availability. 200+ TLDs checked via RDAP instantly.', icon: '🌐', color: 'bg-[#E8C86A]/10' },
  { href: '/capture', name: 'BOSS Capture', desc: 'Screen + camera recording. Mic support. Download instantly. 100% browser.', icon: '📷', color: 'bg-[#C026A6]/10' },
  { href: '/scribe', name: 'BOSS Scribe', desc: 'Live speech-to-text transcription. 12 languages. 100% private.', icon: '📝', color: 'bg-[#5DCAA5]/10' },
  { href: '/calc', name: 'BOSS Calc', desc: 'Calculator, JSON formatter, color picker, base converter, unit converter.', icon: '🔢', color: 'bg-[#6B5CE7]/10' },
  { href: '/code', name: 'BOSS Code', desc: 'AI code generator with live preview. Describe it, get production code.', icon: '⚡', color: 'bg-[#E8C86A]/10' },
  { href: '/leads', name: 'BOSS Leads', desc: 'Find decision makers at any company. AI prospecting with CSV export.', icon: '🎯', color: 'bg-[#D85A30]/10' },
  { href: '/notes', name: 'BOSS Notes', desc: 'Markdown editor with live preview. Sidebar, download .md files.', icon: '✍️', color: 'bg-[#0F8A8A]/10' },
  { href: '/qr', name: 'BOSS QR', desc: 'Generate QR codes from any text or URL. Custom colors and sizes.', icon: '📱', color: 'bg-[#C026A6]/10' },
  { href: '/timer', name: 'BOSS Timer', desc: 'Pomodoro focus timer, stopwatch, countdown. Desktop notifications.', icon: '⏱️', color: 'bg-[#D4531E]/10' },
  { href: '/diff', name: 'BOSS Diff', desc: 'Compare two texts side-by-side. See additions, removals, changes.', icon: '⇄', color: 'bg-[#6B5CE7]/10' },
  { href: '/image', name: 'BOSS Image', desc: 'Resize, compress, convert images. Drag-drop. JPEG, PNG, WebP.', icon: '🖼️', color: 'bg-[#5DCAA5]/10' },
  { href: '/csv', name: 'BOSS CSV', desc: 'Paste CSV, view as spreadsheet, edit cells, sort, search, export.', icon: '📊', color: 'bg-[#E8C86A]/10' },
  { href: '/pdf', name: 'BOSS PDF', desc: 'View PDFs in browser. Combine images into PDF. No upload.', icon: '📄', color: 'bg-[#D85A30]/10' },
];

const coming = [
  { name: 'BOSS Slides', desc: 'AI presentation generator. 38 themes. PPTX export.', icon: '📊', color: 'bg-[#D4531E]/10' },
  { name: 'BOSS Books', desc: 'Full double-entry accounting. Invoices, expenses, P&L.', icon: '📚', color: 'bg-[#0F8A8A]/10' },
  { name: 'BOSS Projects', desc: 'Kanban boards, Gantt charts, sprints.', icon: '📋', color: 'bg-[#6B5CE7]/10' },
  { name: 'BOSS Pipeline', desc: 'Deal management. Revenue forecasting. Close faster.', icon: '💰', color: 'bg-[#E8C86A]/10' },
  { name: 'BOSS Livestream', desc: 'Self-hosted live streaming. Your audience, your data.', icon: '📹', color: 'bg-[#378ADD]/10' },
  { name: 'BOSS Translate', desc: 'AI-powered translation. 50+ languages. Document support.', icon: '🌍', color: 'bg-[#C026A6]/10' },
];

export default function HomePage() {
  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="flex items-center justify-between px-4 md:px-8 py-4">
        <div className="flex items-center gap-2.5">
          <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="Cintrico" className="h-6 spin-slow" />
          <img src="https://cintrico.com/cintrico-wordmark.png" alt="Cintrico" className="h-[14px] opacity-80" />
          <div className="w-px h-5 bg-gray-200 mx-1" />
          <span className="font-bold text-[15px] tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
        </div>
        <div className="flex items-center gap-2">
          <a href="https://cintrico.com" className="text-xs font-semibold text-gray-500 hover:text-gray-900 transition-colors px-3 py-1.5 rounded-lg border border-gray-200 hover:border-[#5DCAA5] hidden sm:block">Enterprise</a>
          <Link href="/settings" className="text-xs font-semibold text-white bg-[#5DCAA5] hover:bg-[#0F8A8A] px-4 py-1.5 rounded-lg transition-colors">Sign in</Link>
        </div>
      </header>

      {/* Hero */}
      <section className="relative pt-16 md:pt-24 pb-16 px-4 text-center max-w-3xl mx-auto overflow-hidden">
        <div className="absolute inset-0 opacity-30" style={{ backgroundImage: 'radial-gradient(circle, #C8C8C0 0.8px, transparent 0.8px)', backgroundSize: '32px 32px' }} />
        <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse 80% 60% at 50% 20%, rgba(15,138,138,0.04) 0%, transparent 70%), radial-gradient(ellipse 60% 50% at 70% 60%, rgba(107,92,231,0.03) 0%, transparent 70%)' }} />
        <div className="relative z-10">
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
            <Link href="/draw" className="px-8 py-3 rounded-xl text-sm font-bold text-white bg-[#0F8A8A] hover:brightness-110 transition-all">Get Started Free</Link>
            <a href="https://cintrico.com" className="px-8 py-3 rounded-xl text-sm font-semibold border border-gray-200 hover:bg-gray-50 transition-all">Enterprise Platform</a>
          </div>
        </div>
      </section>

      {/* Live Tools */}
      <section className="max-w-5xl mx-auto px-4 md:px-8 pb-8">
        <div className="text-[11px] font-bold uppercase tracking-[1.5px] text-gray-400 mb-4 flex items-center gap-2 after:content-[''] after:flex-1 after:h-px after:bg-gray-200">Platform Tools — {tools.length} Live</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 mb-10">
          {tools.map((t, i) => (
            <Link key={t.href} href={t.href}
              className="group bg-white border border-gray-200 rounded-xl p-5 hover:border-[#5DCAA5] hover:-translate-y-1 hover:shadow-lg hover:shadow-[#5DCAA5]/5 transition-all duration-300"
              style={{ animation: `fadeUp 0.5s ease ${i * 0.04}s both` }}>
              <div className="flex items-center justify-between mb-3">
                <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-lg ${t.color} group-hover:scale-110 transition-transform`}>{t.icon}</div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#5DCAA5]/10 text-[#5DCAA5]">live</span>
              </div>
              <div className="font-semibold text-[15px] tracking-tight mb-1">{t.name}</div>
              <div className="text-xs text-gray-400 leading-relaxed">{t.desc}</div>
              <div className="font-mono text-[11px] text-[#0F8A8A] mt-2.5 opacity-0 group-hover:opacity-100 transition-opacity">boss.ceo{t.href}</div>
            </Link>
          ))}
        </div>

        {/* Coming Soon */}
        <div className="text-[11px] font-bold uppercase tracking-[1.5px] text-gray-400 mb-4 flex items-center gap-2 after:content-[''] after:flex-1 after:h-px after:bg-gray-200">Coming Soon</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
          {coming.map((t) => (
            <div key={t.name} className="bg-white border border-gray-200 rounded-xl p-4 opacity-60">
              <div className="flex items-center justify-between mb-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-base ${t.color}`}>{t.icon}</div>
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-400">soon</span>
              </div>
              <div className="font-semibold text-sm tracking-tight mb-1">{t.name}</div>
              <div className="text-[11px] text-gray-400 leading-relaxed">{t.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="flex flex-col sm:flex-row items-center justify-between px-4 md:px-8 py-4 border-t border-gray-200 text-[11px] text-gray-400 gap-2">
        <div className="flex items-center gap-1.5">
          <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-4 spin-slow" />
          <img src="https://cintrico.com/cintrico-wordmark.png" alt="" className="h-2.5 opacity-60" />
          <span className="ml-1">BOSS by <a href="https://cintrico.com" className="text-[#0F8A8A] hover:underline">Cintrico</a></span>
        </div>
        <div className="flex gap-2 items-center">
          <a href="https://cintrico.com/privacy" className="hover:text-gray-600 transition-colors">Privacy</a>
          <span className="text-gray-200">|</span>
          <a href="https://cintrico.com/terms" className="hover:text-gray-600 transition-colors">Terms</a>
          <span className="text-gray-200">|</span>
          <span>&copy; 2026 Cintrico</span>
        </div>
      </footer>
    </div>
  );
}
