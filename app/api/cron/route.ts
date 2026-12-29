import { db, getSettings } from '@/lib/db';
import { json } from '@/lib/http';
import { hasPhonePe } from '@/lib/env';
import { settle } from '@/lib/orders';
import { dropSongs } from '@/lib/songs';

/** Daily: finish payments that the browser and the webhook both missed, end finished sites, later delete their data, and free addresses held by forgotten drafts. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return json({ error: 'Not allowed' }, 401);
  const ago = (days: number) => new Date(Date.now() - days * 864e5).toISOString(), { grace_days } = await getSettings();
  if (hasPhonePe) {
    const open = (await db.select('payments', { status: 'created', created_at: { gt: ago(3) } }, { order: 'created_at', desc: true, limit: 50 })).filter(p => p.checkout_url);
    for (const r of await Promise.allSettled(open.map(settle))) if (r.status === 'rejected') console.error(r.reason);
  }
  const ended = (await db.update('invitations', { status: { in: ['live', 'paused'] }, expires_at: { lt: ago(0) } }, { status: 'expired' })).length;
  const finished = { status: 'expired' as const, expires_at: { lt: ago(grace_days) } }, forgotten = { status: 'draft' as const, updated_at: { lt: ago(30) } };
  const gone = [...await db.select('invitations', finished), ...await db.select('invitations', forgotten)];
  const deleted = await db.remove('invitations', finished), drafts = await db.remove('invitations', forgotten);
  await dropSongs(gone);
  return json({ ended, deleted, drafts });
}
