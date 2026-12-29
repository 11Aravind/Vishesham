import { one } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { hasPhonePe } from '@/lib/env';
import { json, readJson, sameOrigin } from '@/lib/http';
import { checkPayments } from '@/lib/orders';

/** Called by the browser when it comes back from PhonePe. The webhook does the same job if the browser closes early. */
export async function POST(req: Request) {
  if (!sameOrigin(req) || !hasPhonePe) return json({ error: 'Not allowed' }, 403);
  const user = await getUser();
  if (!user) return json({ error: 'Log in again' }, 401);
  const { id } = await readJson(req);
  const inv = typeof id === 'string' ? await one('invitations', { id, user_id: user.id }) : undefined;
  if (!inv) return json({ error: 'Not found' }, 404);
  if (inv.status !== 'draft') return json({ state: 'live' });
  try { return json({ state: (await checkPayments(inv.id)).state }); }
  catch (e) { console.error(e); return json({ state: 'pending' }); }
}
