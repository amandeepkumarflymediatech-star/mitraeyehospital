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

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set('x-pathname', pathname);
  return NextResponse.next({
    request: {
      headers: requestHeaders,
    },
  });
}

export const config = {
  matcher: [
    '/((?!_next/|api/|admin(?:/|$)|assets/|.*\\.(?:css|js|map|png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2|ttf|eot|pdf|xml|json)$).*)',
  ],
};
