'use server';
import { randomUUID } from 'node:crypto';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { shopChanged } from '@/lib/cached';
import { db, one, service, Taken } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { hasSupabase } from '@/lib/env';
import { CATEGORIES, type Category, type Template } from '@/lib/types';

export type FormState = { error?: string; ok?: string };
const money = (v: string, ctx: z.RefinementCtx) => { const n = Math.round(Number(v) * 100); if (!v || !Number.isFinite(n) || n < 100 || n > 1e8) { ctx.addIssue({ code: 'custom', message: 'Price must be ₹1 or more' }); return z.NEVER; } return n; };
const template = z.object({
  name: z.string().trim().min(1, 'Add a name').max(60),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Link name: use small English letters, numbers and hyphens').max(50),
  category: z.enum(Object.keys(CATEGORIES) as [Category, ...Category[]]),
  tagline: z.string().trim().max(120), description: z.string().trim().max(600),
  price: z.string().trim().transform(money), mrp: z.string().trim(),
  validity_days: z.coerce.number('Days must be a number').int().min(1, 'Days must be 1 to 365').max(365, 'Days must be 1 to 365'),
  ceremony_label: z.string().trim().min(1, 'Add the ceremony word').max(40), sort: z.coerce.number().int().min(0).max(9999),
});
const isFile = (v: unknown): v is File => v instanceof File && v.size > 0;

export async function saveTemplate(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin();
  const id = String(f.get('id') || ''), old = id ? await one('templates', { id }) : undefined;
  if (id && !old) return { error: 'This template no longer exists' };
  const p = template.safeParse(Object.fromEntries(f));
  if (!p.success) return { error: p.error.issues[0].message };
  const { price, mrp, ...rest } = p.data, mrp_paise = mrp ? Math.round(Number(mrp) * 100) : null;
  if (mrp_paise !== null && !(mrp_paise > price)) return { error: 'The crossed-out price must be higher than the price' };
  const row: Partial<Template> = { ...rest, price_paise: price, mrp_paise, has_henna: f.has('has_henna'), has_verse: f.has('has_verse'), active: f.has('active') };

  const html = f.get('html'), cover = f.get('cover');
  if (isFile(html)) {
    if (html.size > 2e6) return { error: 'The template file must be under 2 MB' };
    const text = await html.text();
    if (!/<head[\s>]/i.test(text) || !text.includes('window.INVITE')) return { error: 'This file does not read window.INVITE. See the template guide.' };
    row.html = text;
  }
  if (!row.html && !old?.html && !old?.engine) return { error: 'Choose the template file' };
  if (isFile(cover)) {
    const ext = ({ 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png' } as Record<string, string>)[cover.type];
    if (!ext || cover.size > 1.5e6) return { error: 'The cover must be a JPG, PNG or WebP under 1.5 MB' };
    const bytes = Buffer.from(await cover.arrayBuffer());
    if (hasSupabase) {
      const name = `${rest.slug}-${randomUUID().slice(0, 8)}.${ext}`, box = service().storage.from('covers');
      const { error } = await box.upload(name, bytes, { contentType: cover.type, cacheControl: '31536000' });
      if (error) return { error: `Cover upload failed: ${error.message}` };
      row.cover_url = box.getPublicUrl(name).data.publicUrl;
    } else row.cover_url = `data:${cover.type};base64,${bytes.toString('base64')}`;
  }
  let made = '';
  try { if (old) await db.update('templates', { id }, row); else made = (await db.insert('templates', row)).id; }
  catch (e) { if (e instanceof Taken) return { error: 'Another template already uses that link name' }; console.error(e); return { error: 'The database did not accept this. Check the server log.' }; }
  shopChanged(); revalidatePath('/', 'layout');
  if (made) redirect(`/v-admin/templates/${made}?made=1`);
  return { ok: 'Saved' };
}
export async function toggleTemplate(f: FormData) {
  await requireAdmin(); const t = await one('templates', { id: String(f.get('id')) });
  if (t) await db.update('templates', { id: t.id }, { active: !t.active }); shopChanged(); revalidatePath('/', 'layout');
}
export async function deleteTemplate(f: FormData) {
  await requireAdmin(); const id = String(f.get('id'));
  if ((await db.select('invitations', { template_id: id }, { limit: 1 })).length) redirect(`/v-admin/templates/${id}?used=1`);
  await db.remove('templates', { id }); shopChanged(); revalidatePath('/', 'layout'); redirect('/v-admin/templates');
}
export async function setInvitation(f: FormData) {
  await requireAdmin(); const inv = await one('invitations', { id: String(f.get('id')) }), what = f.get('do');
  if (inv && what === 'pause') await db.update('invitations', { id: inv.id, status: 'live' }, { status: 'paused' });
  if (inv && what === 'resume' && inv.expires_at && new Date(inv.expires_at) > new Date()) await db.update('invitations', { id: inv.id, status: 'paused' }, { status: 'live' });
  if (inv && what === 'extend' && inv.expires_at) await db.update('invitations', { id: inv.id, status: { in: ['live', 'paused', 'expired'] } }, { expires_at: new Date(Math.max(+new Date(inv.expires_at), Date.now()) + 30 * 864e5).toISOString(), ...(inv.status === 'expired' ? { status: 'live' } : {}) });
  revalidatePath('/v-admin/invitations');
}
const settings = z.object({ brand_name: z.string().trim().min(1, 'Add a brand name').max(40), support_email: z.union([z.literal(''), z.email('Check the support email')]), support_phone: z.string().trim().max(30), business_name: z.string().trim().max(100), business_address: z.string().trim().max(400), grace_days: z.coerce.number().int().min(0).max(365) });
export async function saveSettings(_: FormState, f: FormData): Promise<FormState> {
  await requireAdmin(); const p = settings.safeParse(Object.fromEntries(f));
  if (!p.success) return { error: p.error.issues[0].message };
  if (!(await db.update('settings', { id: 1 }, p.data)).length) await db.insert('settings', { id: 1, ...p.data });
  shopChanged(); revalidatePath('/', 'layout'); return { ok: 'Saved' };
}
