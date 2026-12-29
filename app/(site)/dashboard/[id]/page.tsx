import { notFound } from 'next/navigation';
import { db, one } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { inviteUrl, LINK } from '@/lib/env';
import { showDate } from '@/lib/types';
import { Maker } from '@/components/Maker';
import { Share } from '@/components/Share';
import { Wait } from '@/components/Wait';

export const metadata = { title: 'Invitation' };
export default async function Manage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ paid?: string }> }) {
  const { id } = await params, { paid } = await searchParams, user = await requireUser(`/dashboard/${id}`);
  const inv = /^[0-9a-f-]{36}$/i.test(id) ? await one('invitations', { id, user_id: user.id }) : undefined;
  if (!inv) notFound();
  const [t, rsvps] = await Promise.all([one('templates', { id: inv.template_id }), db.select('rsvps', { invitation_id: id }, { order: 'created_at', desc: true })]);
  if (!t) notFound();
  const { slug, name, ceremony_label, has_henna, has_verse, price_paise } = t, yes = rsvps.filter(r => r.attending), url = inviteUrl(inv.subdomain);
  const editor = <Maker key={inv.updated_at} t={{ slug, name, ceremony_label, has_henna, has_verse, price_paise }} link={LINK} initial={{ id: inv.id, status: inv.status, details: inv.details, subdomain: inv.subdomain }} />;
  if (inv.status === 'draft') return <main className="wrap page">{paid ? <Wait id={inv.id} /> : <><h1 style={{ marginBottom: 24 }}>Your details</h1>{editor}</>}</main>;
  return <main className="wrap page">
    <h1>{paid && inv.status === 'live' ? 'Your invitation is live' : `${inv.details.bride}, ${inv.details.groom}`}</h1>
    {inv.status === 'live' ? <><div className="bar" style={{ background: 'var(--tint)', margin: '22px 0', fontSize: 'clamp(18px,3vw,26px)' }}><span>{LINK[0]}<em>{inv.subdomain}</em>{LINK[1]}</span></div>
      <Share url={url} text={`${inv.details.bride} ♥ ${inv.details.groom}: വിവാഹത്തിന് സ്നേഹത്തോടെ ക്ഷണിക്കുന്നു`} /><p className="soft" style={{ marginTop: 14 }}>Closes by itself on {showDate(inv.expires_at)}.</p></>
      : <p className="soft" style={{ marginTop: 14 }}>{inv.status === 'expired' ? 'This invitation has finished. Save the guest list if you want it, because we delete it soon.' : 'This site is offline. Contact us if you did not expect that.'}</p>}
    <section style={{ marginTop: 48 }}><h2>Guest replies</h2>
      <div className="nums"><div><b>{yes.reduce((n, r) => n + r.guests, 0)}</b>people coming</div><div><b>{yes.length}</b>said yes</div><div><b>{rsvps.length - yes.length}</b>cannot come</div></div>
      {rsvps.length ? <div className="scroll"><table><thead><tr><th>Name</th><th>Answer</th><th className="n">People</th><th className="n">When</th></tr></thead><tbody>{rsvps.map(r => <tr key={r.id}><td>{r.name}</td><td>{r.attending ? 'Coming' : 'Cannot come'}</td><td className="n">{r.attending ? r.guests : ''}</td><td className="n">{showDate(r.created_at)}</td></tr>)}</tbody></table></div> : <p className="soft">No replies yet. They appear here as guests answer.</p>}</section>
    {inv.status === 'live' && <section style={{ marginTop: 56 }}><h2 style={{ marginBottom: 16 }}>Edit details</h2>{editor}</section>}
  </main>;
}
