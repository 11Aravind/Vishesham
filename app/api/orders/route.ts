import { randomUUID } from 'node:crypto';
import { db, one } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { hasRazorpay, isDemo } from '@/lib/env';
import { json, readJson, sameOrigin } from '@/lib/http';
import { createRazorpayOrder } from '@/lib/orders';

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: 'Not allowed' }, 403);
  const user = await getUser();
  if (!user) return json({ error: 'Log in again to pay' }, 401);
  const { id } = await readJson(req);
  const inv = typeof id === 'string' ? await one('invitations', { id, user_id: user.id }) : undefined;
  if (!inv) return json({ error: 'We could not find this invitation' }, 404);
  if (inv.status !== 'draft') return json({ error: 'This invitation is already paid for' }, 409);
  if (new Date(inv.event_at) < new Date()) return json({ error: 'The wedding date has passed. Edit the date first.' }, 409);
  const t = await one('templates', { id: inv.template_id });
  if (!t?.active) return json({ error: 'This template is no longer sold. Choose another one.' }, 409);
  if (!isDemo && !hasRazorpay) return json({ error: 'Payments are not set up yet' }, 503);

  // The price always comes from the database, never from the browser.
  const old = (await db.select('payments', { invitation_id: inv.id, status: 'created' }, { order: 'created_at', desc: true, limit: 1 }))[0];
  let order = old?.amount_paise === t.price_paise ? old.razorpay_order_id : '';
  if (!order) {
    try { order = isDemo ? `demo_${randomUUID()}` : (await createRazorpayOrder(t.price_paise, inv.id)).id; }
    catch (e) { console.error(e); return json({ error: 'Razorpay did not answer. Try again in a minute.' }, 502); }
    await db.insert('payments', { invitation_id: inv.id, user_id: user.id, user_email: user.email, subdomain: inv.subdomain, template_name: t.name, razorpay_order_id: order, amount_paise: t.price_paise });
  }
  return json({ order, amount: t.price_paise, key: process.env.RAZORPAY_KEY_ID ?? '', email: user.email, demo: isDemo });
}
