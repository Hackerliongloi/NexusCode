import { NextRequest, NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  if (!process.env.VERCEL) return NextResponse.next();
  if (request.nextUrl.pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'Use the organiser portal to manage contests.' }, { status: 404 });
  }
  return NextResponse.redirect('https://nexus-code-organiser.vercel.app/');
}

export const config = { matcher: ['/organiser/:path*', '/api/organiser/:path*'] };
