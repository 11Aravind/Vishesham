'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const post = async (url: string, body: object) => { const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }); return { ok: r.ok, ...(await r.json()) }; };

export function Pay({ id, label, demo }: { id: string; label: string; demo: boolean }) {
  const router = useRouter(), [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const done = () => { router.push(`/dashboard/${id}?paid=1`); router.refresh(); };
  // The back button can bring this page back exactly as it was left, with the button still off.
  useEffect(() => { const back = (e: PageTransitionEvent) => { if (e.persisted) { setBusy(false); setMsg(''); } }; addEventListener('pageshow', back); return () => removeEventListener('pageshow', back); }, []);
  async function pay() {
    setBusy(true); setMsg('');
    try {
      const o = await post('/api/orders', { id });
      if (!o.ok) { setMsg(o.error); return setBusy(false); }
      if (o.demo) { await post('/api/orders/demo', { order: o.order }); return done(); }
      if (o.paid) return done();
      setMsg('Opening PhonePe.'); window.location.assign(o.url);
    } catch { setMsg('We could not reach the server. Check your connection and try again.'); setBusy(false); }
  }
  return <><button className="btn" onClick={pay} disabled={busy}>{demo ? `Pretend to pay ${label}` : `Pay ${label}`}</button><p className="hint" aria-live="polite">{msg}</p></>;
}
