import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { isDemo, PATH_LINKS, ROOT_DOMAIN } from './lib/env';

const adminEmails = () => (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

export async function proxy(req: NextRequest) {
  const host = (req.headers.get('host') || '').toLowerCase(), path = req.nextUrl.pathname;

  // name.yourdomain.com -> that customer's invitation
  if (host.endsWith('.' + ROOT_DOMAIN)) {
    const sub = host.slice(0, -ROOT_DOMAIN.length - 1);
    if (sub !== 'www') {
      if (path === '/api/rsvp' || path === '/api/calendar') return NextResponse.next();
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

  // A second lock on the admin door: even if a page ever forgets its own check, a stranger with no session still can't reach it.
  const guardAdmin = path.startsWith('/v-admin') && path !== '/v-admin/login';
  const toAdminLogin = () => { const url = req.nextUrl.clone(); url.pathname = '/v-admin/login'; url.search = `?next=${encodeURIComponent(path)}`; return NextResponse.redirect(url); };

  let res = NextResponse.next({ request: req });
  const u = process.env.NEXT_PUBLIC_SUPABASE_URL, k = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (u && k && !path.startsWith('/frame/') && !path.startsWith('/api/razorpay') && !path.startsWith('/api/cron')) {
    const s = createServerClient(u, k, { cookies: { getAll: () => req.cookies.getAll(), setAll: list => {
      list.forEach(({ name, value }) => req.cookies.set(name, value));
      res = NextResponse.next({ request: req });
      list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
    } } });
    const { data: { user } } = await s.auth.getUser(); // refreshes the login if it is about to run out
    if (guardAdmin && !(user?.email && user.email_confirmed_at && adminEmails().includes(user.email.toLowerCase()))) return toAdminLogin();
  } else if (guardAdmin && !isDemo) return toAdminLogin();
  return res;
}
export const config = { matcher: ['/((?!_next/|covers/|favicon.ico|icon.svg).*)'] };
