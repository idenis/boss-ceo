'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const apps = [
  { key: '/', name: 'Home', icon: '⌂' },
  { key: '/draw', name: 'Draw', icon: '✏️' },
  { key: '/research', name: 'Research', icon: '🔍' },
  { key: '/domains', name: 'Domains', icon: '🌐' },
  { key: '/capture', name: 'Capture', icon: '📷' },
  { key: '/scribe', name: 'Scribe', icon: '📝' },
  { key: '/calc', name: 'Calc', icon: '🔢' },
  { key: '/code', name: 'Code', icon: '⚡' },
  { key: '/leads', name: 'Leads', icon: '🎯' },
  { key: '/notes', name: 'Notes', icon: '✍️' },
  { key: '/qr', name: 'QR', icon: '📱' },
  { key: '/timer', name: 'Timer', icon: '⏱️' },
  { key: '/diff', name: 'Diff', icon: '⇄' },
  { key: '/image', name: 'Image', icon: '🖼️' },
  { key: '/csv', name: 'CSV', icon: '📊' },
  { key: '/pdf', name: 'PDF', icon: '📄' },
  { key: '/office', name: 'Office', icon: '📄' },
  { key: '/prompts', name: 'Prompts', icon: '🧱' },
  { key: '/repos', name: 'Repos', icon: '📦' },
  { key: '/linkedin-intel', name: 'LinkedIn', icon: '💼' },
  { key: '/video', name: 'Video', icon: '🎬' },
  { key: '/social', name: 'Social', icon: '📢' },
  { key: '/mcp', name: 'MCP', icon: '🔌' },
];

const right = [
  { key: '/settings', name: 'Settings', icon: '⚙️' },
  { key: 'https://cintrico.com', name: 'Enterprise', icon: '🏢', external: true },
];

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const currentApp = apps.find((a) => a.key === pathname);

  return (
    <div className="h-screen flex flex-col">
      {/* Top bar — matches Cintrico navbar style */}
      <nav className="flex items-center justify-between px-3 py-1.5 bg-white/95 backdrop-blur-md border-b border-gray-200 shrink-0 z-10">
        <div className="flex items-center gap-2">
          <Link href="/" className="flex items-center gap-1.5">
            <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-5 spin-slow" />
            <img src="https://cintrico.com/cintrico-wordmark.png" alt="" className="h-3 opacity-80 hidden sm:block" />
          </Link>
          <div className="w-px h-4 bg-gray-200 mx-0.5" />
          <span className="text-xs font-bold tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
          {currentApp && currentApp.key !== '/' && (
            <>
              <span className="text-gray-300 text-xs">/</span>
              <span className="text-xs font-semibold text-gray-500">{currentApp.icon} {currentApp.name}</span>
            </>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <a href="https://cintrico.com" className="hidden sm:inline-block text-[11px] font-semibold text-gray-400 hover:text-gray-700 transition-colors px-2 py-1 rounded-md hover:bg-gray-50">Enterprise</a>
          <Link href="/settings" className="text-[11px] font-semibold text-white bg-[#5DCAA5] hover:bg-[#0F8A8A] px-3 py-1 rounded-full transition-colors">Account</Link>
        </div>
      </nav>

      {/* App content with fade-in animation */}
      <main className="flex-1 overflow-auto" style={{ animation: 'fadeUp 0.3s var(--ease-out)' }}>{children}</main>

      {/* Dock */}
      <nav className="flex items-center justify-center gap-0.5 px-2 py-1 bg-white border-t border-gray-200 shrink-0 overflow-x-auto">
        {apps.map((app) => {
          const active = pathname === app.key;
          return (
            <Link key={app.key} href={app.key}
              className={`flex flex-col items-center gap-0.5 px-1.5 py-1 md:px-2.5 rounded-lg transition-all relative ${active ? 'bg-[#5DCAA5]/10' : 'hover:bg-gray-50'}`}>
              <span className="text-[14px] leading-none">{app.icon}</span>
              <span className={`text-[8px] font-semibold hidden sm:block ${active ? 'text-[#5DCAA5]' : 'text-gray-400'}`}>{app.name}</span>
              {active && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#5DCAA5]" />}
            </Link>
          );
        })}

        <div className="w-px h-5 bg-gray-200 mx-1 shrink-0" />

        {right.map((item) =>
          item.external ? (
            <a key={item.key} href={item.key} target="_blank" rel="noopener"
              className="flex flex-col items-center gap-0.5 px-1.5 py-1 md:px-2.5 rounded-lg hover:bg-gray-50 transition-colors">
              <span className="text-[14px] leading-none">{item.icon}</span>
              <span className="text-[8px] font-semibold text-gray-400 hidden sm:block">{item.name}</span>
            </a>
          ) : (
            <Link key={item.key} href={item.key}
              className={`flex flex-col items-center gap-0.5 px-1.5 py-1 md:px-2.5 rounded-lg transition-colors ${pathname === item.key ? 'bg-[#5DCAA5]/10' : 'hover:bg-gray-50'}`}>
              <span className="text-[14px] leading-none">{item.icon}</span>
              <span className={`text-[8px] font-semibold hidden sm:block ${pathname === item.key ? 'text-[#5DCAA5]' : 'text-gray-400'}`}>{item.name}</span>
            </Link>
          )
        )}
      </nav>

      {/* Footer */}
      <footer className="flex items-center justify-between px-4 py-1.5 bg-white border-t border-gray-200 shrink-0 text-[11px] text-gray-400">
        <div className="flex items-center gap-1.5">
          <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-3 spin-slow" />
          <img src="https://cintrico.com/cintrico-wordmark.png" alt="" className="h-2.5 opacity-60 hidden sm:block" />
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
