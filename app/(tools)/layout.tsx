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
];

const right = [
  { key: '/settings', name: 'Settings', icon: '⚙️' },
  { key: 'https://cintrico.com', name: 'Enterprise', icon: '🏢', external: true },
];

export default function ToolsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="h-screen flex flex-col">
      {/* App content */}
      <main className="flex-1 overflow-auto">{children}</main>

      {/* Dock */}
      <nav className="flex items-center justify-center gap-0.5 px-3 py-1 bg-white border-t border-gray-200 shrink-0">
        {apps.map((app) => {
          const active = pathname === app.key;
          return (
            <Link key={app.key} href={app.key}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 md:px-3 rounded-lg transition-colors relative ${active ? 'bg-[#5DCAA5]/10' : 'hover:bg-gray-50'}`}>
              <span className="text-[15px] leading-none">{app.icon}</span>
              <span className={`text-[9px] font-semibold hidden sm:block ${active ? 'text-[#5DCAA5]' : 'text-gray-400'}`}>{app.name}</span>
              {active && <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-[#5DCAA5]" />}
            </Link>
          );
        })}

        <div className="w-px h-5 bg-gray-200 mx-1 shrink-0" />

        {right.map((item) =>
          item.external ? (
            <a key={item.key} href={item.key} target="_blank" rel="noopener"
              className="flex flex-col items-center gap-0.5 px-2 py-1 md:px-3 rounded-lg hover:bg-gray-50 transition-colors">
              <span className="text-[15px] leading-none">{item.icon}</span>
              <span className="text-[9px] font-semibold text-gray-400 hidden sm:block">{item.name}</span>
            </a>
          ) : (
            <Link key={item.key} href={item.key}
              className={`flex flex-col items-center gap-0.5 px-2 py-1 md:px-3 rounded-lg transition-colors ${pathname === item.key ? 'bg-[#5DCAA5]/10' : 'hover:bg-gray-50'}`}>
              <span className="text-[15px] leading-none">{item.icon}</span>
              <span className={`text-[9px] font-semibold hidden sm:block ${pathname === item.key ? 'text-[#5DCAA5]' : 'text-gray-400'}`}>{item.name}</span>
            </Link>
          )
        )}
      </nav>

      {/* Footer */}
      <footer className="flex items-center justify-between px-4 py-1.5 bg-white border-t border-gray-200 shrink-0 text-[11px] text-gray-400">
        <div className="flex items-center gap-1.5">
          <img src="https://cintrico.com/cintrico-icon.png?v=2" alt="" className="h-3.5 spin-slow" />
          <img src="https://cintrico.com/cintrico-wordmark.png" alt="" className="h-2.5 opacity-60 hidden sm:block" />
          <span className="ml-1">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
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
