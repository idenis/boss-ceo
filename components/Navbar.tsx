'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="fixed top-4 left-0 right-0 z-50 flex justify-center pointer-events-none px-4">
      <nav
        className={`pointer-events-auto flex items-center justify-between px-2 py-1.5 rounded-full transition-all duration-300 w-full max-w-4xl border ${
          scrolled
            ? 'bg-white/95 backdrop-blur-md border-gray-200 shadow-sm'
            : 'bg-white/70 backdrop-blur-sm border-gray-200/60'
        }`}
      >
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2 pl-3 pr-4 border-r border-gray-200">
          <div className="relative flex items-center justify-center shrink-0 w-6 h-6">
            <img
              src="https://cintrico.com/cintrico-icon.png?v=2"
              alt="Cintrico"
              className="w-full h-full object-contain spin-slow"
            />
          </div>
          <img
            src="https://cintrico.com/cintrico-wordmark.png"
            alt="Cintrico"
            className="h-4 object-contain opacity-90 hidden sm:block"
          />
          <span className="text-sm font-bold tracking-tight ml-1">BOSS<span className="text-[#5DCAA5]">.ceo</span></span>
        </Link>

        {/* Nav Links */}
        <div className="hidden md:flex items-center gap-6 text-[13px] font-semibold text-gray-500 flex-1 pl-5 tracking-wide">
          <Link href="/draw" className="hover:text-gray-900 transition-colors">Tools</Link>
          <a href="https://cintrico.com" className="hover:text-gray-900 transition-colors">Enterprise</a>
        </div>

        {/* Auth */}
        <div className="flex items-center gap-2 pr-1">
          <Link
            href="/settings"
            className="hidden sm:inline-block px-4 py-1.5 rounded-full text-[13px] font-bold text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
          >
            Login
          </Link>
          <Link
            href="/settings"
            className="px-4 py-1.5 rounded-full text-[13px] font-bold text-white bg-[#5DCAA5] hover:bg-[#0F8A8A] transition-colors"
          >
            Sign Up Free
          </Link>
        </div>
      </nav>
    </div>
  );
}
