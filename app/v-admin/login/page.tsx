import { redirect } from 'next/navigation';
import { getUser, safeNext } from '@/lib/auth';
import { hasSupabase } from '@/lib/env';
import { AdminLogin } from '@/components/AdminLogin';
export const metadata = { title: 'Admin sign in', robots: { index: false } };
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const q = await searchParams, next = safeNext(q.next, '/v-admin');
  if (await getUser()) redirect(next);
  return <main className="wrap page">{hasSupabase ? <AdminLogin next={next} /> : <p>Login is not set up yet.</p>}</main>;
}
