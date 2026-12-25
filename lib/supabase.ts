import 'server-only';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

export async function supabase() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: { getAll: () => jar.getAll(), setAll: list => { try { list.forEach(({ name, value, options }) => jar.set(name, value, options)); } catch { /* pages cannot set cookies; proxy.ts refreshes them */ } } },
  });
}
