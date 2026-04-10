'use client';

import { useState } from 'react';
import Link from 'next/link';

const FOOTER_TOOLS = [
  { href: '/draw',          name: 'Draw' },
  { href: '/research',      name: 'Research' },
  { href: '/domains',       name: 'Domains' },
  { href: '/capture',       name: 'Capture' },
  { href: '/scribe',        name: 'Scribe' },
  { href: '/calc',          name: 'Calc' },
  { href: '/code',          name: 'Code' },
  { href: '/leads',         name: 'Leads' },
  { href: '/notes',         name: 'Notes' },
  { href: '/qr',            name: 'QR' },
  { href: '/timer',         name: 'Timer' },
  { href: '/diff',          name: 'Diff' },
  { href: '/image',         name: 'Image' },
  { href: '/csv',           name: 'CSV' },
  { href: '/pdf',           name: 'PDF' },
  { href: '/office',        name: 'Office' },
  { href: '/linkedin-intel',name: 'LinkedIn Intel' },
  { href: '/video',         name: 'Videos' },
  { href: '/social',        name: 'Social' },
  { href: '/mcp',           name: 'MCP' },
];

const RESOURCES = [
  { href: 'https://cintrico.com',       name: 'Enterprise Platform', external: true },
  { href: 'https://cintrico.com/about', name: 'About Cintrico',      external: true },
  { href: '/support',                    name: 'Support',             external: false },
  { href: '/settings',                   name: 'Settings',            external: false },
  { href: 'https://cintrico.com/privacy',name: 'Privacy Policy',      external: true },
  { href: 'https://cintrico.com/terms',  name: 'Terms of Service',    external: true },
];

const SOCIAL_LINKS: { name: string; href: string; icon: React.ReactNode }[] = [
  {
    name: 'X',
    href: 'https://x.com/cintrico',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
      </svg>
    ),
  },
  {
    name: 'LinkedIn',
    href: 'https://linkedin.com/company/cintrico',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.063 2.063 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
      </svg>
    ),
  },
  {
    name: 'GitHub',
    href: 'https://github.com/cintrico',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
      </svg>
    ),
  },
  {
    name: 'YouTube',
    href: 'https://youtube.com/@cintrico',
    icon: (
      <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4">
        <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    ),
  },
];

export default function Footer() {
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [error, setError] = useState('');

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const trimmed = email.trim();
    if (!trimmed) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Please enter a valid email');
      return;
    }
    // Persist locally for now (API endpoint can be wired later)
    try {
      const existing = JSON.parse(localStorage.getItem('boss_newsletter') || '[]') as string[];
      if (!existing.includes(trimmed)) {
        existing.push(trimmed);
        localStorage.setItem('boss_newsletter', JSON.stringify(existing));
      }
    } catch { /* ignore */ }
    setSubscribed(true);
    setEmail('');
    setTimeout(() => setSubscribed(false), 4000);
  };

  return (
    <footer className="relative z-10 bg-white border-t border-gray-200 mt-12">
      <div className="max-w-7xl mx-auto px-4 md:px-8 py-12">
        {/* Top grid — brand + columns + newsletter */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 mb-10">
          {/* Brand column */}
          <div className="md:col-span-4">
            <div className="flex items-center gap-2 mb-3">
              <img
                src="https://cintrico.com/cintrico-icon.png?v=2"
                alt="Cintrico"
                className="w-6 h-6 object-contain spin-slow"
              />
              <img
                src="https://cintrico.com/cintrico-wordmark.png"
                alt="Cintrico"
                className="h-[18px] object-contain opacity-80"
              />
              <span className="text-sm font-bold tracking-tight">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
            </div>
            <p className="text-xs text-gray-500 leading-relaxed mb-4 max-w-xs">
              Free AI-powered tools for your business. No credit card, no vendor lock-in.
              Built with care by Cintrico.
            </p>
            {/* Social icons */}
            <div className="flex items-center gap-2">
              {SOCIAL_LINKS.map(s => (
                <a
                  key={s.name}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={s.name}
                  className="w-8 h-8 rounded-full border border-gray-200 text-gray-400 flex items-center justify-center hover:text-[#0F8A8A] hover:border-[#5DCAA5] hover:bg-[#5DCAA5]/5 transition-colors"
                >
                  {s.icon}
                </a>
              ))}
            </div>
          </div>

          {/* Tools columns */}
          <div className="md:col-span-5 grid grid-cols-2 sm:grid-cols-3 gap-6">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[1.2px] text-gray-400 mb-3">Tools · A-I</div>
              <ul className="space-y-2">
                {FOOTER_TOOLS.slice(0, 7).map(t => (
                  <li key={t.href}>
                    <Link href={t.href} className="text-xs text-gray-500 hover:text-[#0F8A8A] transition-colors">
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[1.2px] text-gray-400 mb-3">Tools · L-V</div>
              <ul className="space-y-2">
                {FOOTER_TOOLS.slice(7, 14).map(t => (
                  <li key={t.href}>
                    <Link href={t.href} className="text-xs text-gray-500 hover:text-[#0F8A8A] transition-colors">
                      {t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[1.2px] text-gray-400 mb-3">Resources</div>
              <ul className="space-y-2">
                {RESOURCES.map(r =>
                  r.external ? (
                    <li key={r.href}>
                      <a
                        href={r.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-gray-500 hover:text-[#0F8A8A] transition-colors"
                      >
                        {r.name}
                      </a>
                    </li>
                  ) : (
                    <li key={r.href}>
                      <Link href={r.href} className="text-xs text-gray-500 hover:text-[#0F8A8A] transition-colors">
                        {r.name}
                      </Link>
                    </li>
                  )
                )}
              </ul>
            </div>
          </div>

          {/* Newsletter signup */}
          <div className="md:col-span-3">
            <div className="text-[11px] font-bold uppercase tracking-[1.2px] text-gray-400 mb-3">Newsletter</div>
            <p className="text-xs text-gray-500 leading-relaxed mb-3">
              Get new tools, tips, and product updates. No spam, unsubscribe anytime.
            </p>
            <form onSubmit={handleSubscribe} className="flex flex-col gap-2">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="text-xs px-3 py-2 border border-gray-200 rounded-lg outline-none focus:border-[#5DCAA5] text-gray-900 placeholder:text-gray-400"
                required
              />
              <button
                type="submit"
                className="text-xs font-semibold px-3 py-2 rounded-lg bg-[#0F8A8A] text-white hover:bg-[#0a6e6e] transition-colors"
              >
                {subscribed ? '✓ Subscribed' : 'Subscribe'}
              </button>
            </form>
            {error && <div className="text-[10px] text-red-500 mt-1.5">{error}</div>}
            {subscribed && <div className="text-[10px] text-[#0F8A8A] mt-1.5">Thanks! Check your inbox.</div>}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-6 border-t border-gray-100 flex flex-col md:flex-row items-center justify-between gap-3 text-[11px] text-gray-400">
          <div className="flex items-center gap-4">
            <span>&copy; 2026 Cintrico. All rights reserved.</span>
            <a href="https://cintrico.com/privacy" className="hover:text-gray-700 transition-colors">Privacy</a>
            <span className="text-gray-200">·</span>
            <a href="https://cintrico.com/terms" className="hover:text-gray-700 transition-colors">Terms</a>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#5DCAA5] animate-pulse" />
            <span>All systems operational</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
