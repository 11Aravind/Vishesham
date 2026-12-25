import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { inviteUrl } from '@/lib/env';
import { setInvitation } from '@/app/v-admin/actions';
import { showDate, type Status } from '@/lib/types';
import { Cover } from '@/components/Design';
const TABS: [string, string][] = [['', 'All'], ['live', 'Live'], ['draft', 'Unpaid'], ['paused', 'Offline'], ['expired', 'Finished']], NAME: Record<Status, string> = { live: 'Live', draft: 'Unpaid', paused: 'Offline', expired: 'Finished' };
const Do = ({ id, what, label }: { id: string; what: string; label: string }) => <form action={setInvitation}><input type="hidden" name="id" value={id} /><input type="hidden" name="do" value={what} /><button className="btn line">{label}</button></form>;
export default async function List({ searchParams }: { searchParams: Promise<{ s?: string; q?: string }> }) {
  await requireAdmin(); const { s = '', q = '' } = await searchParams, [all, ts] = await Promise.all([db.select('invitations', {}, { order: 'created_at', desc: true }), db.select('templates')]);
  const find = q.trim().toLowerCase(), list = all.filter(i => (!s || i.status === s) && (!find || [i.subdomain, i.user_email, i.details.bride, i.details.groom].some(v => v.toLowerCase().includes(find))));
  return <><h1 style={{ marginBottom: 22 }}>Invitations</h1><nav className="tabs">{TABS.map(([k, l]) => <Link key={k} href={k ? `?s=${k}` : '/v-admin/invitations'} aria-current={s === k ? 'page' : undefined}>{l}</Link>)}</nav>
    <form className="acts" style={{ maxWidth: 520, flexWrap: 'nowrap' }}>{s && <input type="hidden" name="s" value={s} />}<input id="q" name="q" type="search" defaultValue={q} placeholder="Name, link or email" aria-label="Search invitations" /><button className="btn">Search</button></form>
    {list.length ? <div className="cards">{list.slice(0, 100).map(i => { const t = ts.find(x => x.id === i.template_id); return <article className="card" key={i.id}><div className="pic">{t && <Cover t={t} />}</div>
      <div style={{ overflowWrap: 'anywhere' }}><h2>{i.details.bride}, {i.details.groom}</h2><p className="soft">{i.user_email}</p><p>{i.status === 'live' ? <a href={inviteUrl(i.subdomain)} target="_blank" rel="noopener">{i.subdomain}</a> : i.subdomain}</p><p className="soft">Wedding {showDate(i.event_at)}{i.expires_at && `, closes ${showDate(i.expires_at)}`}</p><p style={{ marginTop: 6 }}><span className={`tag ${i.status}`}>{NAME[i.status]}</span></p></div>
      {i.status !== 'draft' && <div className="acts">{i.status === 'live' && <Do id={i.id} what="pause" label="Take offline" />}{i.status === 'paused' && <Do id={i.id} what="resume" label="Put back" />}<Do id={i.id} what="extend" label="Add 30 days" /></div>}</article>; })}</div> : <p className="soft" style={{ marginTop: 20 }}>Nothing matches.</p>}{list.length > 100 && <p className="soft" style={{ marginTop: 20 }}>Showing the newest 100. Search to find older ones.</p>}</>;
}
