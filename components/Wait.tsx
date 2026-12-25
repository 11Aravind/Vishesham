'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
/** Shown when the bank has taken the money but Razorpay has not confirmed it yet. */
export function Wait() {
  const router = useRouter(), [n, setN] = useState(0);
  useEffect(() => { if (n >= 20) return; const id = setTimeout(() => { router.refresh(); setN(n + 1); }, 3000); return () => clearTimeout(id); }, [n, router]);
  return <><h1>Confirming your payment</h1><p className="soft" style={{ marginTop: 16, maxWidth: '36em' }}>{n < 20 ? 'This usually takes a few seconds. The page updates by itself.' : 'This is taking longer than usual. Your site will open as soon as the bank confirms, and you do not need to pay again. If it is still closed in an hour, contact us.'}</p></>;
}
