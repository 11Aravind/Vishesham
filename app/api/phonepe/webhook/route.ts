import { json } from '@/lib/http';
import { one } from '@/lib/db';
import { refunded, settle } from '@/lib/orders';
import { fromPhonePe } from '@/lib/phonepe';

export async function POST(req: Request) {
  if (!fromPhonePe(req.headers.get('authorization') ?? '')) return json({ error: 'Not allowed' }, 401);
  let e; try { e = await req.json(); } catch { return json({ error: 'Bad request' }, 400); }
  const p = e?.payload;
  // Repeated deliveries are harmless: settle() and refunded() only change what has not changed yet.
  if (e?.event === 'checkout.order.completed' && typeof p?.merchantOrderId === 'string') {
    const pay = await one('payments', { order_id: p.merchantOrderId });
    if (pay) await settle(pay); // asks PhonePe again instead of trusting the message
  }
  if (e?.event === 'pg.refund.completed' && p?.state === 'COMPLETED' && typeof p.originalMerchantOrderId === 'string') {
    const pay = await one('payments', { order_id: p.originalMerchantOrderId });
    if (pay && Number(p.amount) >= pay.amount_paise) await refunded(p.originalMerchantOrderId);
  }
  return json({ ok: true });
}
