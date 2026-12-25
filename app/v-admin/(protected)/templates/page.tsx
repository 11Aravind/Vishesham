import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { toggleTemplate } from '@/app/v-admin/actions';
import { CATEGORIES } from '@/lib/types';
import { Cost, Cover } from '@/components/Design';
export default async function List() {
  await requireAdmin();
  const [list, invs] = await Promise.all([db.select('templates', {}, { order: 'sort' }), db.select('invitations')]);
  return <><div className="head"><h1>Templates</h1><Link className="btn" href="/v-admin/templates/new">Add template</Link></div>
    <div className="cards">{list.map(t => <article className="card" key={t.id}><div className="pic"><Cover t={t} /></div>
      <div><h2>{t.name}</h2><p className="soft">{CATEGORIES[t.category]}, <Cost t={t} /></p><p className="soft">{invs.filter(i => i.template_id === t.id && i.status !== 'draft').length} sold</p><p style={{ marginTop: 6 }}><span className={`tag ${t.active ? 'live' : ''}`}>{t.active ? 'On sale' : 'Hidden'}</span></p></div>
      <div className="acts"><form action={toggleTemplate}><input type="hidden" name="id" value={t.id} /><button className="btn line">{t.active ? 'Hide' : 'Put on sale'}</button></form><Link className="btn" href={`/v-admin/templates/${t.id}`}>Edit</Link></div></article>)}</div></>;
}
