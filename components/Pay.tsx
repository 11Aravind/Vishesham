'use client';
import Script from 'next/script';
import { useState } from 'react';
import { useRouter } from 'next/navigation';

type Rzp = new (o: object) => { open(): void; on(e: string, f: (r: { error?: { description?: string } }) => void): void };
const post = async (url: string, body: object) => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { ok: r.ok, ...(await r.json()) }; };

export function Pay({ id, label, brand, demo }: { id: string; label: string; brand: string; demo: boolean }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const done = () => { router.push(`/dashboard/${id}?paid=1`); router.refresh(); };
  async function pay() {
    setBusy(true); setMsg('');
    try {
      const o = await post('/api/orders', { id });
      if (!o.ok) { setMsg(o.error); return setBusy(false); }
      if (o.demo) { await post('/api/orders/demo', { order: o.order }); return done(); }
      const R = (window as unknown as { Razorpay?: Rzp }).Razorpay;
      if (!R) { setMsg('The payment window is still loading. Try again in a moment.'); return setBusy(false); }
      const w = new R({ key: o.key, order_id: o.order, amount: o.amount, currency: 'INR', name: brand, description: 'Wedding invitation website', prefill: { email: o.email }, theme: { color: '#9f1239' }, modal: { ondismiss: () => setBusy(false) },
        handler: async (r: object) => { setMsg('Payment received. Opening your site.'); await post('/api/orders/verify', r).catch(() => {}); done(); } });
      w.on('payment.failed', r => setMsg(r.error?.description || 'The payment did not go through. You can try again.'));
      w.open();
    } catch { setMsg('We could not reach the server. Check your connection and try again.'); setBusy(false); }
  }
  return <>{!demo && <Script src="https://checkout.razorpay.com/v1/checkout.js" />}<button className="btn" onClick={pay} disabled={busy}>{demo ? `Pretend to pay ${label}` : `Pay ${label}`}</button><p className="hint" aria-live="polite">{msg}</p></>;
}
