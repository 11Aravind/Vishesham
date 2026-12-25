import { z } from 'zod';
import { db, one } from '@/lib/db';
import { PATH_LINKS, ROOT_DOMAIN } from '@/lib/env';
import { json as reply, readJson, sameOrigin } from '@/lib/http';

const schema = z.object({ guest_key: z.string().regex(/^[a-z0-9-]{8,64}$/i), name: z.string().trim().min(1).max(60), guests: z.number().int().min(1).max(20), attending: z.boolean() });

// A sandboxed page has no origin of its own, so its reply must be marked readable. This route never uses logins.
const json = (data: unknown, status = 200) => { const r = reply(data, status); if (PATH_LINKS) r.headers.set('access-control-allow-origin', '*'); return r; };

export async function POST(req: Request) {
  if (!sameOrigin(req) && !(PATH_LINKS && req.headers.get('origin') === 'null')) return json({ error: 'Not allowed' }, 403);
  const host = (req.headers.get('host') || '').toLowerCase(), body = schema.safeParse(await readJson(req));
  const site = host.endsWith('.' + ROOT_DOMAIN) ? host.slice(0, -ROOT_DOMAIN.length - 1) : PATH_LINKS ? new URL(req.url).searchParams.get('site') : null;
  if (!site || !body.success) return json({ error: 'Bad request' }, 400);
  const inv = await one('invitations', { subdomain: site, status: 'live' });
  if (!inv || !inv.expires_at || new Date(inv.expires_at) < new Date()) return json({ error: 'Closed' }, 410);
  // Answering again from the same phone replaces the first answer.
  if ((await db.update('rsvps', { invitation_id: inv.id, guest_key: body.data.guest_key }, body.data)).length) return json({ ok: true });
  if ((await db.select('rsvps', { invitation_id: inv.id })).length >= 3000) return json({ error: 'Full' }, 429);
  await db.insert('rsvps', { invitation_id: inv.id, ...body.data });
  return json({ ok: true });
}
