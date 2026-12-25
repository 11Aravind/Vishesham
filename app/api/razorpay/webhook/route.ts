import { json } from '@/lib/http';
import { fulfil, refunded, signed } from '@/lib/orders';

export async function POST(req: Request) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET, raw = await req.text(); // the signature covers the exact raw text
  if (!secret || !signed(raw, req.headers.get('x-razorpay-signature') ?? '', secret)) return json({ error: 'Bad signature' }, 400);
  const e = JSON.parse(raw), pay = e.payload?.payment?.entity, order = e.payload?.order?.entity;
  // Repeated deliveries are harmless: fulfil() and refunded() only change what has not changed yet.
  if (e.event === 'order.paid' && order?.id && pay?.id) await fulfil(order.id, pay.id, order.amount_paid);
  if (e.event === 'refund.processed' && pay?.order_id && pay.amount_refunded >= pay.amount) await refunded(pay.order_id);
  return json({ ok: true });
}
