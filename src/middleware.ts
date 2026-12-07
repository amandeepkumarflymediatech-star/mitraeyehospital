import { NextRequest, NextResponse } from 'next/server';

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (
    pathname === '/llms.txt' ||
    pathname === '/llms.txt/' ||
    pathname === '/llms.text' ||
    pathname === '/llms.text/'
  ) {
    return NextResponse.rewrite(new URL('/api/llms/', req.url));
  }

  if (pathname === '/robots.txt' || pathname === '/robots.txt/') {
    return NextResponse.rewrite(new URL('/api/robots/', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/robots.txt', '/robots.txt/', '/llms.txt', '/llms.txt/', '/llms.text', '/llms.text/'],
};
