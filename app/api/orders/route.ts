import { randomUUID } from 'node:crypto';
import { db, one } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { fakePay, hasPhonePe } from '@/lib/env';
import { json, readJson, sameOrigin } from '@/lib/http';
import { checkPayments } from '@/lib/orders';
import { createPayment, ORDER_PREFIX } from '@/lib/phonepe';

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
  if (!fakePay && !hasPhonePe) return json({ error: 'Payments are not set up yet' }, 503);

  // The price always comes from the database, never from the browser.
  const amount = t.price_paise, order = `${fakePay ? 'demo_' : ORDER_PREFIX}${randomUUID()}`;
  const row = { invitation_id: inv.id, user_id: user.id, user_email: user.email, subdomain: inv.subdomain, template_name: t.name, order_id: order, amount_paise: amount };
  if (fakePay) { await db.insert('payments', row); return json({ demo: true, order }); }
  try {
    // Look at the earlier tries first, so nobody pays twice for one invitation.
    const { state, open } = await checkPayments(inv.id);
    if (state === 'live') return json({ paid: true });
    const usable = open?.checkout_url && open.amount_paise === amount && open.checkout_expires_at && +new Date(open.checkout_expires_at) > Date.now() + 120_000;
    if (usable) return json({ url: open.checkout_url });
    if (state === 'pending') return json({ error: 'Your last payment is still being confirmed. Wait a few minutes before you try again.' }, 409);
    // sameOrigin() has already checked that this is our own address.
    const { url, expiresAt } = await createPayment(order, amount, `${req.headers.get('origin')}/dashboard/${inv.id}?paid=1`);
    await db.insert('payments', { ...row, checkout_url: url, checkout_expires_at: expiresAt });
    return json({ url });
  } catch (e) { console.error(e); return json({ error: 'We could not open the payment page. Try again in a minute.' }, 502); }
}
