import { one } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { hasRazorpay } from '@/lib/env';
import { json, readJson, sameOrigin } from '@/lib/http';
import { fulfil, readRazorpayOrder, signed } from '@/lib/orders';

/** Called by the browser right after payment. The webhook does the same job if the browser closes early. */
export async function POST(req: Request) {
  if (!sameOrigin(req) || !hasRazorpay) return json({ error: 'Not allowed' }, 403);
  const user = await getUser();
  if (!user) return json({ error: 'Log in again' }, 401);
  const { razorpay_order_id: o, razorpay_payment_id: p, razorpay_signature: s } = await readJson(req);
  if (![o, p, s].every(v => typeof v === 'string')) return json({ error: 'Incomplete' }, 400);
  if (!signed(`${o}|${p}`, s, process.env.RAZORPAY_KEY_SECRET!)) return json({ error: 'This payment could not be verified' }, 400);
  if (!await one('payments', { razorpay_order_id: o, user_id: user.id })) return json({ error: 'Not found' }, 404);
  try {
    const order = await readRazorpayOrder(o);
    if (order.status === 'paid' && await fulfil(o, p, order.amount_paid) === 'live') return json({ live: true });
  } catch (e) { console.error(e); }
  return json({ live: false }, 202); // paid but not settled yet: the webhook will finish it
}
