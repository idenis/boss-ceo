import { NextRequest, NextResponse } from 'next/server';

export function middleware(req: NextRequest) {
  const host = req.headers.get('host') || '';

  // support.boss.ceo → rewrite to /support
  if (host.startsWith('support.')) {
    const url = req.nextUrl.clone();
    // Already on /support path — let it through
    if (url.pathname.startsWith('/support')) return NextResponse.next();
    // Rewrite root and all paths to /support
    url.pathname = `/support${url.pathname === '/' ? '' : url.pathname}`;
    return NextResponse.rewrite(url);
  }

  // office.boss.ceo → rewrite to /office (future)
  if (host.startsWith('office.')) {
    const url = req.nextUrl.clone();
    if (url.pathname.startsWith('/office')) return NextResponse.next();
    url.pathname = `/office${url.pathname === '/' ? '' : url.pathname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next|api|favicon.ico|.*\\..*).*)'],
};
