'use client';

import Link from 'next/link';

export function AnthropicBanner({ user, hasKey, loading }: { user: any; hasKey: boolean; loading: boolean }) {
  if (loading) return null;
  if (user && hasKey) return null;

  return (
    <div className="mx-4 mt-3 p-3 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-800 flex items-center justify-between gap-3">
      {!user ? (
        <>
          <span>🔒 Sign in to use this tool</span>
          <Link href="/settings" className="text-xs font-semibold bg-[#5DCAA5] text-white px-3 py-1 rounded-md shrink-0">Sign in</Link>
        </>
      ) : (
        <>
          <span>🔑 This tool requires an <strong>Anthropic (Claude)</strong> API key. You can get one at <a href="https://console.anthropic.com" target="_blank" rel="noopener" className="underline">console.anthropic.com</a></span>
          <Link href="/settings" className="text-xs font-semibold bg-[#5DCAA5] text-white px-3 py-1 rounded-md shrink-0">Add Key</Link>
        </>
      )}
    </div>
  );
}
