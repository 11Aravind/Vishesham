import { db, getSettings } from '@/lib/db';
import { json } from '@/lib/http';
import { dropSongs } from '@/lib/songs';

/** Daily: end finished sites, later delete their data, and free addresses held by forgotten drafts. */
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get('authorization') !== `Bearer ${process.env.CRON_SECRET}`) return json({ error: 'Not allowed' }, 401);
  const ago = (days: number) => new Date(Date.now() - days * 864e5).toISOString(), { grace_days } = await getSettings();
  const ended = (await db.update('invitations', { status: { in: ['live', 'paused'] }, expires_at: { lt: ago(0) } }, { status: 'expired' })).length;
  const finished = { status: 'expired' as const, expires_at: { lt: ago(grace_days) } }, forgotten = { status: 'draft' as const, updated_at: { lt: ago(30) } };
  const gone = [...await db.select('invitations', finished), ...await db.select('invitations', forgotten)];
  const deleted = await db.remove('invitations', finished), drafts = await db.remove('invitations', forgotten);
  await dropSongs(gone);
  return json({ ended, deleted, drafts });
}
