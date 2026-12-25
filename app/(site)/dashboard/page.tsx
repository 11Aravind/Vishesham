import Link from 'next/link';
import { db } from '@/lib/db';
import { requireUser } from '@/lib/auth';
import { inviteUrl } from '@/lib/env';
import { deleteDraft } from '@/app/actions';
import { showDate } from '@/lib/types';
import { Cover } from '@/components/Design';

export const metadata = { title: 'My invitations' };
const LABEL = { draft: 'Not paid yet', live: 'Live', paused: 'Offline', expired: 'Finished' };
export default async function Dashboard() {
  const user = await requireUser('/dashboard');
  const [list, ts] = await Promise.all([db.select('invitations', { user_id: user.id }, { order: 'created_at', desc: true }), db.select('templates')]);
  return <main className="wrap page"><div className="head"><h1>My invitations</h1><Link className="btn" href="/#designs">Make a new one</Link></div>
    {list.length ? <div className="cards">{list.map(i => { const t = ts.find(x => x.id === i.template_id); return <article className="card" key={i.id}>
      <div className="pic">{t && <Cover t={t} />}</div>
      <div><h2>{i.details.bride}, {i.details.groom}</h2><p className="soft">{showDate(i.event_at)}, {i.details.venue}</p><p style={{ marginTop: 6 }}><span className={`tag ${i.status}`}>{LABEL[i.status]}</span></p></div>
      <div className="acts">{i.status === 'draft' ? <><Link className="btn" href={`/checkout/${i.id}`}>Pay and go live</Link><Link className="btn line" href={`/dashboard/${i.id}`}>Edit</Link><form action={deleteDraft}><input type="hidden" name="id" value={i.id} /><button className="link">Delete draft</button></form></> : <>{i.status === 'live' && <a className="btn line" href={inviteUrl(i.subdomain)} target="_blank" rel="noopener">Open site</a>}<Link className="btn" href={`/dashboard/${i.id}`}>Manage</Link></>}</div>
    </article>; })}</div> : <p className="soft" style={{ marginTop: 20 }}>Nothing here yet. Pick a design and your invitation will show up on this page.</p>}
  </main>;
}
