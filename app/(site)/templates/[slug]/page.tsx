import Link from 'next/link';
import { notFound } from 'next/navigation';
import { db, one } from '@/lib/db';
import { Cost, Shelf } from '@/components/Design';

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P) { const t = await one('templates', { slug: (await params).slug, active: true }); return { title: t?.name ?? 'Design' }; }
export default async function Look({ params }: P) {
  const { slug } = await params, all = await db.select('templates', { active: true }, { order: 'sort' }), i = all.findIndex(t => t.slug === slug), t = all[i];
  if (!t) notFound();
  const n = all.length, next = all[(i + 1) % n], prev = all[(i + n - 1) % n], others = [...all.filter(x => x !== t && x.category === t.category), ...all.filter(x => x !== t && x.category !== t.category)].slice(0, 4);
  return <main><div className="viewer"><div className="vgrid">
    <div className="vtop"><Link href="/#designs" aria-label="Back to all designs">×</Link><b>{t.name}</b>{n > 1 && <><Link href={`/templates/${prev.slug}`} replace aria-label={`Previous design: ${prev.name}`}>‹</Link><Link href={`/templates/${next.slug}`} replace aria-label={`Next design: ${next.name}`}>›</Link></>}</div>
    <div className="vframe"><iframe key={t.slug} src={`/frame/${t.slug}`} title={`${t.name} preview. Scroll inside it.`} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" /></div>
    <div className="vfacts"><p>{t.description || t.tagline}</p><ul className="ticks"><li>Your own link and guest replies</li><li>Map, countdown and WhatsApp sharing</li><li>Online until {t.validity_days} days after the wedding</li><li>Change your details any time</li></ul><p className="soft small">Scroll inside the phone. The names are samples.</p></div>
    <div className="vbar"><div><span className="cost"><Cost t={t} /></span><div className="soft small">One payment</div></div><Link className="btn" href={`/create/${t.slug}`}>Use this design</Link></div>
  </div></div>
    {others.length > 0 && <section className="vmore"><div className="wrap"><h2>More designs</h2><Shelf list={others} /></div></section>}
  </main>;
}
