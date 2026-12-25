import Link from 'next/link';
import { db, getSettings } from '@/lib/db';
import { LINK } from '@/lib/env';
import { CATEGORIES, type Category } from '@/lib/types';
import { Shelf } from '@/components/Design';

const STEP = 12;
export default async function Home({ searchParams }: { searchParams: Promise<{ type?: string; show?: string }> }) {
  const q = await searchParams, [all, s] = await Promise.all([db.select('templates', { active: true }, { order: 'sort' }), getSettings()]);
  const kinds = (Object.keys(CATEGORIES) as Category[]).filter(c => all.some(t => t.category === c)), type = kinds.find(c => c === q.type);
  const list = type ? all.filter(t => t.category === type) : all, show = Math.min(500, Math.max(STEP, Number(q.show) || STEP)), days = all[0]?.validity_days ?? 30;
  const to = (t?: string, n?: number) => '/?' + new URLSearchParams({ ...(t && { type: t }), ...(n && { show: String(n) }) });
  return <main>
    <section className="hero"><div className="wrap"><h1>A wedding invitation your guests walk through</h1><p>Pick a design, add your names, and share the link on WhatsApp.</p></div></section>
    <section className="designs wrap" id="designs">
      {kinds.length > 1 && <nav className="tabs" aria-label="Type of design"><Link scroll={false} href="/" aria-current={!type ? 'page' : undefined}>All</Link>{kinds.map(c => <Link scroll={false} key={c} href={to(c)} aria-current={type === c ? 'page' : undefined}>{CATEGORIES[c]}</Link>)}</nav>}
      {list.length ? <Shelf list={list.slice(0, show)} /> : <p className="soft">New designs are on their way.</p>}
      {list.length > show && <div className="more"><Link scroll={false} className="btn line" href={to(type, show + STEP)}>Show more designs</Link></div>}
    </section>
    <section className="band" style={{ background: 'var(--tint)' }}><div className="wrap"><h2>How it works</h2><ol className="steps">
      <li><h3>Preview a design</h3><p className="soft">Tap any design and scroll through all of it.</p></li>
      <li><h3>Add your details</h3><p className="soft">Names, date and place. You see them in the design as you type.</p></li>
      <li><h3>Pay once</h3><p className="soft">UPI, card or net banking.</p></li>
      <li><h3>Share the link</h3><p className="soft">Your site opens right after payment. Send it on WhatsApp.</p></li></ol></div></section>
    <section className="band"><div className="wrap" style={{ display: 'grid', gap: 18 }}><h2>You get your own link</h2><div className="bar" style={{ background: 'var(--tint)' }}><span>{LINK[0]}<em>anu-rahul</em>{LINK[1]}</span></div>
      <ul className="ticks"><li>Guests can reply and say how many are coming</li><li>One tap opens the venue in Google Maps</li><li>You can change details after paying</li><li>It closes by itself {days} days after the wedding</li></ul></div></section>
    <section className="band" style={{ paddingTop: 0 }}><div className="wrap"><h2 style={{ marginBottom: 10 }}>Questions</h2>
      <details><summary>Do guests need an app?</summary><p>No. The link opens on any phone or computer.</p></details>
      <details><summary>What if the wedding date changes?</summary><p>Change it yourself in My invitations. You can move it by up to 180 days.</p></details>
      <details><summary>Can I type in Malayalam?</summary><p>Yes. Type names and places in Malayalam or English. The rest of the design is in Malayalam.</p></details>
      <details><summary>What happens when the site closes?</summary><p>The link shows a short thank-you message. We delete your details and guest replies {s.grace_days} days later.</p></details></div></section>
  </main>;
}
