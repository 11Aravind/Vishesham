'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { db, one, Taken } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { isDemo, RESERVED } from '@/lib/env';
import { detailsSchema, eventAt, subdomainSchema } from '@/lib/invite';
import { expiry } from '@/lib/orders';
import { supabase } from '@/lib/supabase';

export type SaveResult = { id?: string; login?: boolean; saved?: boolean; errors?: Record<string, string>; message?: string };

/** Creates a draft, or changes one the customer already has. */
export async function saveInvitation(input: { id?: string; slug: string; subdomain: string; details: unknown }): Promise<SaveResult> {
  const user = await getUser();
  if (!user) return { login: true };
  const errors: Record<string, string> = {};
  const d = detailsSchema.safeParse(input.details), s = subdomainSchema.safeParse(input.subdomain);
  if (!d.success) for (const i of d.error.issues) errors[String(i.path[0])] ??= i.message;
  if (!s.success) errors.subdomain = s.error.issues[0].message;
  else if (RESERVED.has(s.data)) errors.subdomain = 'That address is not available';
  if (d.success) {
    const at = eventAt(d.data);
    if (isNaN(+at) || at.toISOString().slice(0, 4) > String(new Date().getFullYear() + 3)) errors.date = 'Check the date';
    else if (at < new Date() && !input.id) errors.date = 'Pick a date that has not passed';
  }
  if (Object.keys(errors).length || !d.success || !s.success) return { errors };
  const event_at = eventAt(d.data).toISOString(), updated_at = new Date().toISOString();
  try {
    if (input.id) {
      const inv = await one('invitations', { id: String(input.id), user_id: user.id });
      if (!inv) return { message: 'We could not find this invitation' };
      if (inv.status === 'expired' || inv.status === 'paused') return { message: 'This site is offline, so it cannot be changed' };
      if (inv.status === 'draft') {
        if (new Date(event_at) < new Date()) return { errors: { date: 'Pick a date that has not passed' } };
        await db.update('invitations', { id: inv.id, status: 'draft' }, { details: d.data, subdomain: s.data, event_at, updated_at });
        return { id: inv.id, saved: true };
      }
      // Live: guests already have the link, so the address stays. A postponed wedding may move up to 180 days.
      if (inv.subdomain !== s.data) return { errors: { subdomain: 'The address cannot change after you go live' } };
      if (+new Date(event_at) > +new Date(inv.first_event_at ?? inv.event_at) + 180 * 864e5) return { errors: { date: 'You can move the date by up to 180 days. Contact us for more.' } };
      const t = await one('templates', { id: inv.template_id });
      await db.update('invitations', { id: inv.id, status: 'live' }, { details: d.data, event_at, updated_at, ...(event_at !== new Date(inv.event_at).toISOString() ? { expires_at: expiry(event_at, t?.validity_days ?? 30) } : {}) });
      revalidatePath(`/dashboard/${inv.id}`);
      return { id: inv.id, saved: true };
    }
    const t = await one('templates', { slug: String(input.slug), active: true });
    if (!t) return { message: 'This design is no longer sold' };
    if ((await db.select('invitations', { user_id: user.id, status: 'draft' })).length >= 10) return { message: 'You already have 10 unpaid drafts. Delete one from My invitations first.' };
    const row = await db.insert('invitations', { user_id: user.id, user_email: user.email, template_id: t.id, subdomain: s.data, details: d.data, event_at });
    return { id: row.id };
  } catch (e) {
    if (e instanceof Taken) return { errors: { subdomain: 'Someone has taken that address' } };
    console.error(e); return { message: 'Something went wrong on our side. Try again.' };
  }
}
export async function deleteDraft(form: FormData) {
  const user = await getUser(); if (!user) redirect('/login');
  await db.remove('invitations', { id: String(form.get('id')), user_id: user.id, status: 'draft' });
  revalidatePath('/dashboard');
}
export async function signOut() { if (!isDemo) await (await supabase()).auth.signOut(); redirect('/'); }
