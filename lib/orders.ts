import 'server-only';
import { db, one } from './db';
import { ORDER_PREFIX, readOrder } from './phonepe';
import type { Invitation, Payment } from './types';

/** live: paid. pending: the bank is still deciding. open: not paid yet, but still can be. failed: needs a new order. */
export type PayState = 'live' | 'pending' | 'open' | 'failed';

/** Asks PhonePe what happened to one order, and opens the site if it was paid. */
export async function settle(pay: Payment): Promise<PayState> {
  if (!pay.order_id?.startsWith(ORDER_PREFIX)) return 'failed';
  const o = await readOrder(pay.order_id);
  if (!o) return 'failed';
  if (o.state === 'COMPLETED') {
    const paymentId = o.paymentDetails?.find(d => d.state === 'COMPLETED')?.transactionId ?? o.orderId ?? pay.order_id;
    const result = await fulfil(pay.order_id, paymentId, Number(o.amount));
    if (result === 'live') return 'live';
    console.error(`Order ${pay.order_id} is complete at PhonePe but was not accepted: ${result}`);
    return 'pending';
  }
  if (o.state !== 'PENDING') return 'failed';
  // PhonePe starts a pending QR payment as soon as it draws the code, so on its own that does not mean anyone has paid.
  return o.paymentDetails?.some(d => d.state === 'PENDING' && d.paymentMode !== 'UPI_QR') ? 'pending' : 'open';
}
/** Checks the unfinished orders of one invitation, newest first. `open` is one the customer can still pay. */
export async function checkPayments(invitationId: string): Promise<{ state: PayState; open?: Payment }> {
  const rows = (await db.select('payments', { invitation_id: invitationId, status: 'created' }, { order: 'created_at', desc: true, limit: 5 })).filter(p => p.checkout_url);
  const states = await Promise.all(rows.map(settle));
  return { state: states.find(s => s === 'live') ?? states.find(s => s === 'pending') ?? states[0] ?? 'failed', open: rows.find((_, i) => states[i] === 'open' || states[i] === 'pending') };
}

/**
 * Turns a paid order into a live site. Both the browser and the PhonePe webhook call this, often at the same
 * moment, so every step is safe to repeat. The site goes live first: if anything stops halfway, the retry finishes it.
 */
export async function fulfil(orderId: string, paymentId: string, amountPaid: number): Promise<'live' | 'unknown' | 'short'> {
  const pay = await one('payments', { order_id: orderId });
  if (!pay) return 'unknown';
  if (!(amountPaid >= pay.amount_paise)) return 'short'; // also catches a missing amount
  if (pay.status === 'refunded') return 'unknown';
  if (pay.invitation_id) {
    const inv = await one('invitations', { id: pay.invitation_id });
    if (inv?.status === 'draft') await publish(inv);
  }
  await db.update('payments', { id: pay.id, status: 'created' }, { status: 'paid', payment_id: paymentId, paid_at: new Date().toISOString() });
  return 'live';
}
export const expiry = (eventAt: string, days: number) => new Date(new Date(eventAt).getTime() + days * 864e5).toISOString();
async function publish(inv: Invitation) {
  const t = await one('templates', { id: inv.template_id });
  await db.update('invitations', { id: inv.id, status: 'draft' }, { status: 'live', published_at: new Date().toISOString(), first_event_at: inv.event_at, expires_at: expiry(inv.event_at, t?.validity_days ?? 30) });
}
/** A full refund takes the site offline. The admin can bring it back. */
export async function refunded(orderId: string) {
  const rows: Payment[] = await db.update('payments', { order_id: orderId, status: { in: ['created', 'paid'] } }, { status: 'refunded' });
  const id = rows[0]?.invitation_id;
  if (!id) return;
  const others = await db.select('payments', { invitation_id: id, status: 'paid' }, { limit: 1 });
  if (!others.length) await db.update('invitations', { id, status: 'live' }, { status: 'paused' });
}
