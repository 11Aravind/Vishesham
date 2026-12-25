import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { getSettings, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { isDemo, LINK } from '@/lib/env';
import { expiry } from '@/lib/orders';
import { rupees, showDate } from '@/lib/types';
import { Pay } from '@/components/Pay';

export const metadata = { title: 'Payment' };
const uuid = /^[0-9a-f-]{36}$/i;
export default async function Checkout({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, user = await requireUser(`/checkout/${id}`);
  const inv = uuid.test(id) ? await one('invitations', { id, user_id: user.id }) : undefined;
  if (!inv) notFound();
  if (inv.status !== 'draft') redirect(`/dashboard/${id}`);
  const [t, s] = await Promise.all([one('templates', { id: inv.template_id }), getSettings()]);
  if (!t) notFound();
  return <main className="wrap page"><h1>Check and pay</h1>
    <dl className="bill">
      <div><dt>Couple</dt><dd>{inv.details.bride}, {inv.details.groom}</dd></div>
      <div><dt>Wedding</dt><dd>{showDate(inv.event_at)}, {inv.details.venue}</dd></div>
      <div><dt>Link</dt><dd>{LINK.join(inv.subdomain)}</dd></div>
      <div><dt>Design</dt><dd>{t.name}</dd></div>
      <div><dt>Stays up until</dt><dd>{showDate(expiry(inv.event_at, t.validity_days))}</dd></div>
      <div className="sum"><dt>Total</dt><dd>{rupees(t.price_paise)}</dd></div>
    </dl>
    <Pay id={inv.id} label={rupees(t.price_paise)} brand={s.brand_name} demo={isDemo} />
    <p className="soft small" style={{ marginTop: 16 }}>By paying you agree to the <Link href="/terms">terms</Link> and <Link href="/refunds">refund policy</Link>. <Link href={`/dashboard/${inv.id}`}>Change details</Link></p>
  </main>;
}
