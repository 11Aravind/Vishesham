import { one } from '@/lib/db';
import { RESERVED } from '@/lib/env';
import { getUser } from '@/lib/auth';
import { json } from '@/lib/http';
import { subdomainSchema } from '@/lib/invite';

export async function GET(req: Request) {
  const p = subdomainSchema.safeParse(new URL(req.url).searchParams.get('name') ?? '');
  if (!p.success) return json({ ok: false, message: p.error.issues[0].message });
  if (RESERVED.has(p.data)) return json({ ok: false, message: 'That address is not available' });
  const inv = await one('invitations', { subdomain: p.data });
  const mine = inv && inv.user_id === (await getUser())?.id;
  return json(!inv || mine ? { ok: true, message: mine ? 'This is already yours' : 'Available' } : { ok: false, message: 'Someone has taken that address' });
}
