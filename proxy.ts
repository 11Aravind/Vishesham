import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { PATH_LINKS, ROOT_DOMAIN } from './lib/env';

export async function proxy(req: NextRequest) {
  const host = (req.headers.get('host') || '').toLowerCase(), path = req.nextUrl.pathname;

  // name.yourdomain.com -> that customer's invitation
  if (host.endsWith('.' + ROOT_DOMAIN)) {
    const sub = host.slice(0, -ROOT_DOMAIN.length - 1);
    if (sub !== 'www') {
      if (path === '/api/rsvp') return NextResponse.next();
      const url = req.nextUrl.clone();
      url.pathname = path === '/' && /^[a-z0-9-]+$/.test(sub) ? `/live/${sub}` : '/live/-';
      url.search = '';
      return NextResponse.rewrite(url);
    }
  }
  // Free address: /i/name -> the same invitation page
  if (PATH_LINKS && path.startsWith('/i/')) {
    const url = req.nextUrl.clone(), sub = path.slice(3).replace(/\/$/, '');
    url.pathname = `/live/${/^[a-z0-9-]+$/.test(sub) ? sub : '-'}`; url.search = '';
    return NextResponse.rewrite(url);
  }
  if (path.startsWith('/live/')) return new NextResponse('Not found', { status: 404 });

  let res = NextResponse.next({ request: req });
  const u = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (u && k && !path.startsWith('/frame/') && !path.startsWith('/api/razorpay') && !path.startsWith('/api/cron')) {
    const s = createServerClient(u, k, { cookies: { getAll: () => req.cookies.getAll(), setAll: list => {
      list.forEach(({ name, value }) => req.cookies.set(name, value));
      res = NextResponse.next({ request: req });
      list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
    } } });
    await s.auth.getUser(); // refreshes the login if it is about to run out
  }
  return res;
}
export const config = { matcher: ['/((?!_next/|covers/|favicon.ico|icon.svg).*)'] };
