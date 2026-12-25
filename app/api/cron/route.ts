import { db, getSettings } from '@/lib/db';
import { json } from '@/lib/http';

/** Daily: end finished sites, later delete their data, and free addresses held by forgotten drafts. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return json({ error: 'Not allowed' }, 401);
  const ago = (days: number) => new Date(Date.now() - days * 864e5).toISOString(), { grace_days } = await getSettings();
  const ended = (await db.update('invitations', { status: { in: ['live', 'paused'] }, expires_at: { lt: ago(0) } }, { status: 'expired' })).length;
  const deleted = await db.remove('invitations', { status: 'expired', expires_at: { lt: ago(grace_days) } });
  const drafts = await db.remove('invitations', { status: 'draft', updated_at: { lt: ago(30) } });
  return json({ ended, deleted, drafts });
}
