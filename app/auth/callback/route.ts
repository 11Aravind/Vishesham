import { NextResponse } from 'next/server';
import { safeNext } from '@/lib/auth';
import { hasSupabase, siteUrl } from '@/lib/env';
import { supabase } from '@/lib/supabase';
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams, code = q.get('code');
  if (hasSupabase && code) { const { error } = await (await supabase()).auth.exchangeCodeForSession(code); if (!error) return NextResponse.redirect(siteUrl + safeNext(q.get('next'))); }
  return NextResponse.redirect(siteUrl + '/login?error=link');
}
