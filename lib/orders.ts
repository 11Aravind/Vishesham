import 'server-only';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { db, one } from './db';
import type { Invitation, Payment } from './types';

const api = async (path: string, body?: object) => {
  const r = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: body ? 'POST' : 'GET', cache: 'no-store', body: body && JSON.stringify(body), signal: AbortSignal.timeout(15000),
    headers: { authorization: 'Basic ' + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString('base64'), 'content-type': 'application/json' },
  });
  if (!r.ok) throw new Error(`Razorpay answered ${r.status}: ${(await r.text()).slice(0, 300)}`);
  return r.json();
};
export const createRazorpayOrder = (amount: number, receipt: string): Promise<{ id: string }> => api('/orders', { amount, currency: 'INR', receipt });
export const readRazorpayOrder = (id: string): Promise<{ id: string; status: string; amount_paid: number }> => api(`/orders/${encodeURIComponent(id)}`);

export function signed(message: string, signature: string, secret: string) {
  const a = createHmac('sha256', secret).update(message).digest(), b = Buffer.from(signature, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Turns a paid order into a live site. Both the browser and the Razorpay webhook call this, often at the same
 * moment, so every step is safe to repeat. The site goes live first: if anything stops halfway, the retry finishes it.
 */
export async function fulfil(orderId: string, paymentId: string, amountPaid: number): Promise<'live' | 'unknown' | 'short'> {
  const pay = await one('payments', { razorpay_order_id: orderId });
  if (!pay) return 'unknown';
  if (amountPaid < pay.amount_paise) return 'short';
  if (pay.status === 'refunded') return 'unknown';
  if (pay.invitation_id) {
    const inv = await one('invitations', { id: pay.invitation_id });
    if (inv?.status === 'draft') await publish(inv);
  }
  await db.update('payments', { id: pay.id, status: 'created' }, { status: 'paid', razorpay_payment_id: paymentId, paid_at: new Date().toISOString() });
  return 'live';
}
export const expiry = (eventAt: string, days: number) => new Date(new Date(eventAt).getTime() + days * 864e5).toISOString();
async function publish(inv: Invitation) {
  const t = await one('templates', { id: inv.template_id });
  await db.update('invitations', { id: inv.id, status: 'draft' }, { status: 'live', published_at: new Date().toISOString(), first_event_at: inv.event_at, expires_at: expiry(inv.event_at, t?.validity_days ?? 30) });
}
/** A full refund takes the site offline. The admin can bring it back. */
export async function refunded(orderId: string) {
  const rows: Payment[] = await db.update('payments', { razorpay_order_id: orderId, status: { in: ['created', 'paid'] } }, { status: 'refunded' });
  const id = rows[0]?.invitation_id;
  if (!id) return;
  const others = await db.select('payments', { invitation_id: id, status: 'paid' }, { limit: 1 });
  if (!others.length) await db.update('invitations', { id, status: 'live' }, { status: 'paused' });
}
