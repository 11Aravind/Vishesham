import { one } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { fakePay } from '@/lib/env';
import { json, readJson, sameOrigin } from '@/lib/http';
import { fulfil } from '@/lib/orders';

/** Pretend payment. Exists only in demo mode without PhonePe keys. */
export async function POST(req: Request) {
  if (!fakePay || !sameOrigin(req)) return json({ error: 'Not found' }, 404);
  const { order } = await readJson(req), user = await getUser();
  const pay = typeof order === 'string' ? await one('payments', { order_id: order, user_id: user!.id }) : undefined;
  if (!pay) return json({ error: 'Not found' }, 404);
  await fulfil(order, 'demo_payment', pay.amount_paise);
  return json({ live: true });
}
