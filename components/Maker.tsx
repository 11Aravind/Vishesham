'use client';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { saveInvitation } from '@/app/actions';
import { detailsSchema, emptyDetails, suggestSubdomain, toInvite } from '@/lib/invite';
import { type Details, type Status, type Template } from '@/lib/types';
import { Phone } from './Phone';
import { Song } from './Song';

type T = Pick<Template, 'slug' | 'name' | 'ceremony_label' | 'has_henna' | 'has_verse' | 'price_paise'>;
type Text = Exclude<keyof Details, 'showVerse' | 'music'>;
const STEPS: { name: string; keys: string[] }[] = [
  { name: 'Couple', keys: ['bride', 'groom'] }, { name: 'Wedding', keys: ['date', 'time', 'venue', 'area', 'mapUrl'] },
  { name: 'Families', keys: ['brideParents', 'brideHouse', 'groomParents', 'groomHouse'] }, { name: 'Food', keys: ['feast', 'henna', 'showVerse'] }, { name: 'Song', keys: ['music'] }, { name: 'Link', keys: ['subdomain'] },
];

export function Maker({ t, link, initial }: { t: T; link: [string, string]; initial?: { id: string; status: Status; details: Details; subdomain: string } }) {
  const router = useRouter(), key = `draft:${t.slug}`, live = initial?.status === 'live', top = useRef<HTMLFormElement>(null);
  const [d, setD] = useState<Details>(initial?.details ?? emptyDetails), [sub, setSub] = useState(initial?.subdomain ?? ''), typed = useRef(Boolean(initial));
  const [step, setStep] = useState(0), [reached, setReached] = useState(initial ? STEPS.length - 1 : 0);
  const [errors, setErrors] = useState<Record<string, string>>({}), [msg, setMsg] = useState(''), [busy, setBusy] = useState(false), [open, setOpen] = useState(false);
  const [free, setFree] = useState<{ ok: boolean; message: string } | null>(null), [ready, setReady] = useState(false);

  // Unsaved work, and the step they were on, survive a refresh and the trip to the login page.
  useEffect(() => { if (!initial) try { const s = JSON.parse(localStorage.getItem(key) || 'null'); if (s?.d) { setD({ ...emptyDetails, ...s.d }); setSub(s.sub || ''); setStep(s.step || 0); setReached(s.reached || 0); typed.current = Boolean(s.typed); } } catch { /* nothing saved */ } setReady(true); }, [initial, key]);
  useEffect(() => { if (ready && !initial) try { localStorage.setItem(key, JSON.stringify({ d, sub, step, reached, typed: typed.current })); } catch { /* private mode */ } }, [d, sub, step, reached, ready, initial, key]);
  useEffect(() => { if (!typed.current) setSub(suggestSubdomain(d)); }, [d]);
  useEffect(() => {
    setFree(null); if (sub.length < 3 || live) return;
    const stop = new AbortController(), id = setTimeout(() => fetch(`/api/address?name=${encodeURIComponent(sub)}`, { signal: stop.signal }).then(r => r.json()).then(setFree).catch(() => {}), 450);
    return () => { clearTimeout(id); stop.abort(); };
  }, [sub, live]);
  const next = useMemo(() => `/frame/${t.slug}#${encodeURIComponent(JSON.stringify(toInvite(d, t)))}`, [d, t]), [src, setSrc] = useState(`/frame/${t.slug}`);
  useEffect(() => { const id = setTimeout(() => setSrc(next), 900); return () => clearTimeout(id); }, [next]);
  useEffect(() => { document.body.style.overflow = open ? 'hidden' : ''; return () => { document.body.style.overflow = ''; }; }, [open]);

  const field = (k: Text, label: string, x: { hint?: string; type?: string; placeholder?: string; opt?: boolean; max?: number } = {}): ReactNode => <div>
    <label htmlFor={k}>{label}{x.opt && <span className="soft" style={{ fontWeight: 400 }}> (optional)</span>}</label>
    <input id={k} type={x.type ?? 'text'} value={d[k]} maxLength={x.max} placeholder={x.placeholder} enterKeyHint="next" aria-invalid={Boolean(errors[k])} aria-describedby={`${k}-h`} onChange={e => { setD({ ...d, [k]: e.target.value }); setErrors({ ...errors, [k]: '' }); setMsg(''); }} />
    <p id={`${k}-h`} className={errors[k] ? 'hint err' : 'hint'}>{errors[k] || x.hint}</p></div>;

  const go = (n: number) => { setStep(n); setReached(Math.max(reached, n)); setMsg(''); const y = top.current!.getBoundingClientRect().top + scrollY - 16; if (scrollY > y) scrollTo(0, y); };
  const fail = (e: Record<string, string>) => { setErrors(e); const at = STEPS.findIndex(s => s.keys.some(k => e[k])); if (at >= 0) setStep(at); setTimeout(() => (document.querySelector('[aria-invalid=true]') as HTMLElement | null)?.focus(), 30); };
  /** Checks one step, so people fix things where they are. */
  function good(n: number) {
    const r = detailsSchema.safeParse(d), e: Record<string, string> = {};
    if (!r.success) for (const i of r.error.issues) if (STEPS[n].keys.includes(String(i.path[0]))) e[String(i.path[0])] ??= i.message;
    if (Object.keys(e).length) fail(e);
    return !Object.keys(e).length;
  }
  const jump = (n: number) => { if (n <= step || good(step)) go(n); };

  async function save() {
    setBusy(true); setMsg('');
    const r = await saveInvitation({ id: initial?.id, slug: t.slug, subdomain: sub, details: d }).catch(() => ({ message: 'We could not reach the server. Check your connection and try again.' } as Awaited<ReturnType<typeof saveInvitation>>));
    if (r.login) return router.push(`/login?next=${encodeURIComponent(`/create/${t.slug}`)}`);
    if (r.id && !live) { try { localStorage.removeItem(key); } catch { /* fine */ } return router.push(`/checkout/${r.id}`); }
    setBusy(false);
    if (r.errors) { fail(r.errors); setMsg(''); } else setMsg(r.message ?? 'Saved. Guests see the change now.');
  }
  const last = step === STEPS.length - 1;
  return <div className="maker">
    <form ref={top} onSubmit={e => { e.preventDefault(); if (live || last) save(); else if (good(step)) go(step + 1); }} noValidate>
      <ol className="trail" aria-label="Steps">{STEPS.map((s, i) => <li key={s.name} className={i < step || live ? 'done' : ''}><button type="button" disabled={i > reached} aria-current={i === step ? 'step' : undefined} aria-label={`Step ${i + 1}: ${s.name}`} onClick={() => jump(i)}>{i === step ? s.name : <span>{s.name}</span>}</button></li>)}</ol>
      {step === 0 && <div className="part"><h2>Who is getting married?</h2>{field('bride', "Bride's name", { max: 24, placeholder: 'അനു' })}{field('groom', "Groom's name", { max: 24, placeholder: 'രാഹുൽ' })}</div>}
      {step === 1 && <div className="part"><h2>When and where?</h2><div className="two">{field('date', 'Wedding date', { type: 'date' })}{field('time', 'Ceremony time', { type: 'time' })}</div>{field('venue', 'Venue name', { max: 60 })}{field('area', 'Town and district', { max: 80, placeholder: 'ഗുരുവായൂർ, തൃശ്ശൂർ' })}{field('mapUrl', 'Google Maps link', { opt: true, type: 'url', hint: 'In Google Maps, open the venue, tap Share, then Copy link.' })}</div>}
      {step === 2 && <div className="part"><h2>Who is inviting?</h2>{field('brideParents', "Bride's parents", { max: 60, placeholder: 'സുരേഷും ലതയും' })}{field('brideHouse', "Bride's house name", { opt: true, max: 60 })}{field('groomParents', "Groom's parents", { max: 60 })}{field('groomHouse', "Groom's house name", { opt: true, max: 60 })}</div>}
      {step === 3 && <div className="part"><h2>Food and functions</h2><p className="soft">Leave a box empty and that part will not show.</p>{field('feast', 'Food or reception', { opt: true, max: 90, placeholder: 'ഉച്ചയ്ക്ക് 12 മുതൽ, ഊട്ടുപുരയിൽ' })}{t.has_henna && field('henna', 'Mylanchi night', { opt: true, max: 90, hint: 'Day, time and place' })}
        {t.has_verse && <label className="check"><input type="checkbox" checked={d.showVerse} onChange={e => setD({ ...d, showVerse: e.target.checked })} /><span>Show the scripture verse</span></label>}</div>}
      {step === 4 && <Song value={d.music} error={errors.music} next={initial ? `/dashboard/${initial.id}` : `/create/${t.slug}`} onChange={music => { setD(x => ({ ...x, music })); setErrors({ ...errors, music: '' }); setMsg(''); }} />}
      {step === 5 && <div className="part"><h2>{live ? 'Your link' : 'Choose your link'}</h2><p className="addr2">{link[0]}<em>{sub || 'anu-rahul'}</em>{link[1]}</p>
        <div><label htmlFor="subdomain">Your part of the link</label><input id="subdomain" value={sub} disabled={live} maxLength={40} autoCapitalize="none" autoCorrect="off" spellCheck={false} aria-invalid={Boolean(errors.subdomain)} placeholder="anu-rahul" onChange={e => { typed.current = true; setSub(e.target.value.toLowerCase().replace(/\s+/g, '-')); setErrors({ ...errors, subdomain: '' }); setMsg(''); }} />
          <p className={`hint ${errors.subdomain || (free && !free.ok) ? 'err' : free?.ok ? 'ok' : ''}`} aria-live="polite">{errors.subdomain || free?.message || (live ? 'The link stays the same once guests have it.' : 'Use English letters, numbers and hyphens.')}</p></div></div>}
      <div className="bottom"><p aria-live="polite" className={/^Saved/.test(msg) ? 'ok' : 'err'}>{msg}</p>
        <div className="acts"><button type="button" className="btn line show" onClick={() => { setSrc(next); setOpen(true); }}>Preview</button>{step > 0 && !live && <button type="button" className="btn line back" aria-label="Back" onClick={() => go(step - 1)}>‹</button>}<button className="btn" disabled={busy}>{busy ? 'Saving' : live ? 'Save changes' : last ? 'Continue' : 'Next'}</button></div></div>
    </form>
    <aside className={open ? 'open' : ''}><Phone src={src} title="Your invitation preview" /><p className="soft small said">Your design, with samples where you have not typed yet.</p>{open && <button type="button" className="btn gold" onClick={() => setOpen(false)}>Close preview</button>}</aside>
  </div>;
}
