import { redirect } from 'next/navigation';
import { getUser, safeNext } from '@/lib/auth';
import { hasSupabase } from '@/lib/env';
import { Login } from '@/components/Login';
export const metadata = { title: 'Log in' };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const q = await searchParams, next = safeNext(q.next);
  if (await getUser()) redirect(next);
  return <main className="wrap page">{q.error && <p className="err box" style={{ marginBottom: 20 }}>That link has expired or was already used. Log in, or ask for a new one.</p>}{hasSupabase ? <Login next={next} google={process.env.NEXT_PUBLIC_GOOGLE_LOGIN === '1'} /> : <p>Login is not set up yet.</p>}</main>;
}
