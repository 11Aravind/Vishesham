import 'server-only';
import { service } from './db';
import { hasSupabase } from './env';
import type { Invitation } from './types';

const refs = (list: Pick<Invitation, 'details'>[]) => list.flatMap(i => i.details.music?.kind === 'file' ? [i.details.music.ref] : []);

/** Deletes the uploaded songs of invitations that are gone. A failure here must never stop the clean-up itself. */
export async function dropSongs(gone: Pick<Invitation, 'details'>[]) {
  const list = refs(gone); if (!hasSupabase || !list.length) return;
  for (let i = 0; i < list.length; i += 100) { const { error } = await service().storage.from('music').remove(list.slice(i, i + 100)); if (error) console.error('Songs not deleted:', error.message); }
}

/** Clears songs this customer uploaded over a day ago and never used. Returns how many files they still have. */
export async function tidySongs(userId: string, theirs: Pick<Invitation, 'details'>[]) {
  const box = service().storage.from('music'), { data, error } = await box.list(userId, { limit: 100 });
  if (error) throw new Error(`Storage: ${error.message}`);
  const used = new Set(refs(theirs)), day = Date.now() - 864e5;
  const old = data.filter(f => !used.has(`${userId}/${f.name}`) && +new Date(f.created_at ?? Date.now()) < day).map(f => `${userId}/${f.name}`);
  if (old.length) await box.remove(old);
  return data.length - old.length;
}
