import { one } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { isDemo } from '@/lib/env';
import { json, readJson, sameOrigin } from '@/lib/http';
import { fulfil } from '@/lib/orders';

/** Pretend payment. Exists only in demo mode. */
export async function POST(req: Request) {
  if (!isDemo || !sameOrigin(req)) return json({ error: 'Not found' }, 404);
  const { order } = await readJson(req), user = await getUser();
  const pay = typeof order === 'string' ? await one('payments', { razorpay_order_id: order, user_id: user!.id }) : undefined;
  if (!pay) return json({ error: 'Not found' }, 404);
  await fulfil(pay.razorpay_order_id, 'demo_payment', pay.amount_paise);
  return json({ live: true });
}
