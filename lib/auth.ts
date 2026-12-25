import 'server-only';
import { cache } from 'react';
import { notFound, redirect } from 'next/navigation';
import { hasSupabase, isDemo } from './env';
import { supabase } from './supabase';

export type User = { id: string; email: string; admin: boolean };
const admins = () => (process.env.ADMIN_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

export const getUser = cache(async (): Promise<User | null> => {
  if (isDemo) return { id: 'demo-user', email: 'demo@localhost', admin: true };
  if (!hasSupabase) return null;
  const { data: { user } } = await (await supabase()).auth.getUser();
  if (!user?.email) return null;
  return { id: user.id, email: user.email, admin: Boolean(user.email_confirmed_at) && admins().includes(user.email.toLowerCase()) };
});
export async function requireUser(next: string) { return (await getUser()) ?? redirect(`/login?next=${encodeURIComponent(next)}`); }
/** Call this at the top of every admin page and every admin action. */
export async function requireAdmin() { const u = await requireUser('/admin'); return u.admin ? u : notFound(); }
/** Only paths on this site, so a login link can never send someone elsewhere. */
export const safeNext = (v: unknown) => typeof v === 'string' && /^\/(?![\/\\])[^\s\\]*$/.test(v) ? v : '/dashboard';
