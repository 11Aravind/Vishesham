'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

const TRIES = 20, text = { marginTop: 16, maxWidth: '36em' };
/** Shown when the customer comes back from PhonePe. Asks the server what happened until there is a clear answer. */
export function Wait({ id }: { id: string }) {
  const router = useRouter(), [n, setN] = useState(0), [state, setState] = useState('pending');
  useEffect(() => {
    if (n >= TRIES || state === 'failed') return;
    let on = true;
    const timer = setTimeout(async () => {
      let next = 'pending';
      try { const r = await fetch('/api/orders/verify', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id }) }); if (r.ok) next = (await r.json()).state; } catch { /* try again */ }
      if (!on) return;
      if (next === 'live') router.refresh();
      setState(next); setN(n + 1);
    }, n ? 3000 : 0);
    return () => { on = false; clearTimeout(timer); };
  }, [n, state, id, router]);
  const again = <p style={{ marginTop: 22 }}><Link className="btn" href={`/checkout/${id}`}>Back to payment</Link></p>;
  if (state === 'failed') return <><h1>The payment did not go through</h1><p className="soft" style={text}>Your details are saved and you can try again. If money left your account, the bank normally returns it by itself.</p>{again}</>;
  if (state === 'open') return <><h1>You have not paid yet</h1><p className="soft" style={text}>Your details are saved. If you have just paid, wait a few seconds and this page updates by itself.</p>{again}</>;
  return <><h1>Confirming your payment</h1><p className="soft" style={text}>{n < TRIES ? 'This usually takes a few seconds. The page updates by itself.' : 'This is taking longer than usual. Your site will open as soon as the bank confirms, and you do not need to pay again. If it is still closed in an hour, contact us.'}</p></>;
}
