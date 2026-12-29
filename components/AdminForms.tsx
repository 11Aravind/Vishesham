'use client';
import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { saveSettings, saveTemplate, type FormState } from '@/app/v-admin/actions';
import { Frame } from './Frame';
import { CATEGORIES, type Category, type Settings, type Template } from '@/lib/types';

/** Sends the form without React clearing it, so nothing typed is lost when there is a mistake. */
const useForm = (action: (s: FormState, f: FormData) => Promise<FormState>, extra?: (f: FormData) => void) => { const [state, run, busy] = useActionState(action, {}); return { state, busy, onSubmit: (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = new FormData(e.currentTarget); extra?.(f); startTransition(() => run(f)); } }; };
const F = ({ id, label, hint, children, ...x }: { id: string; label: string; hint?: string; children?: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) => <div><label htmlFor={id}>{label}</label>{children ?? <input id={id} name={id} {...x} />}{hint && <p className="hint">{hint}</p>}</div>;
const End = ({ s, busy, label }: { s: FormState; busy: boolean; label: string }) => <div className="bottom"><p className={s.error ? 'err' : 'ok'} aria-live="polite">{s.error || s.ok}</p><div className="acts"><button className="btn" disabled={busy}>{busy ? 'Saving' : label}</button></div></div>;
const WORD: Record<Category, string> = { hindu: 'താലികെട്ട്', christian: 'മിന്നുകെട്ട്', muslim: 'നിക്കാഹ്', unique: 'വിവാഹം', party: 'ആഘോഷം' };

export function TemplateForm({ t, bridge, stamp }: { stamp?: number; t?: Omit<Template, 'html'> & { custom: boolean }; bridge: string }) {
  const [html, setHtml] = useState(''), [cat, setCat] = useState<Category>(t?.category ?? 'hindu'), [word, setWord] = useState(t?.ceremony_label ?? WORD.hindu), [slug, setSlug] = useState(t?.slug ?? ''), auto = useRef(!t), [parts, setParts] = useState({ henna: t?.has_henna ?? false, verse: t?.has_verse ?? false });
  const [shot, setShot] = useState<{ file: File; url: string } | null>(null), [note, setNote] = useState(''), frame = useRef<HTMLDivElement>(null);
  const { state, busy, onSubmit } = useForm(saveTemplate, f => { if (shot) f.set('cover', shot.file); });
  useEffect(() => {
    const got = async (e: MessageEvent) => {
      if (e.source !== frame.current?.querySelector('iframe')?.contentWindow || typeof e.data !== 'object' || !e.data || !('cover' in e.data)) return;
      const url = e.data.cover; if (typeof url !== 'string' || !/^data:image\/(webp|png|jpeg);base64,/.test(url)) return setNote('This design does not draw on a canvas, so choose a picture file instead.');
      const [head, body] = url.split(','), type = head.slice(5, head.indexOf(';')), bytes = Uint8Array.from(atob(body), c => c.charCodeAt(0));
      setShot({ file: new File([bytes], 'cover', { type }), url }); setNote('Cover taken. Save to keep it.');
    };
    addEventListener('message', got); return () => removeEventListener('message', got);
  }, []);
  async function pick(file?: File) {
    if (!file) return setHtml('');
    const text = (await file.text()).replace(/<head[^>]*>/i, m => `${m}<style>html,body{scrollbar-width:none!important}</style>`), at = text.toLowerCase().lastIndexOf('</body>'), tag = `<script>${bridge}</script>`;
    setHtml(at < 0 ? text + tag : text.slice(0, at) + tag + text.slice(at)); setParts({ henna: /data-part=["']henna/.test(text), verse: /data-part=["']verse/.test(text) }); setShot(null);
  }
  const box = 'allow-scripts allow-popups allow-popups-to-escape-sandbox';
  return <div className="edit"><form onSubmit={onSubmit}>{t && <input type="hidden" name="id" value={t.id} />}<div style={{ display: 'grid', gap: 24 }}>
    <div className="drop"><label htmlFor="html" style={{ margin: 0 }}>{t ? 'Replace the template file' : 'Choose the template file'}</label><input id="html" name="html" type="file" accept=".html,text/html" onChange={e => pick(e.target.files?.[0])} /><p className="hint" style={{ margin: 0 }}>One .html file under 2 MB. <Link href="/v-admin/guide">How to make one</Link></p></div>
    <F id="name" label="Name" defaultValue={t?.name} required onChange={e => { if (auto.current) setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')); }} />
    <div className="two"><F id="category" label="Type"><select id="category" name="category" value={cat} onChange={e => { const c = e.target.value as Category; if (word === WORD[cat]) setWord(WORD[c]); setCat(c); }}>{Object.entries(CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></F><F id="price" label="Price in rupees" type="number" min={1} step="0.01" inputMode="decimal" defaultValue={t && t.price_paise / 100} required /></div>
    <F id="tagline" label="Short line" maxLength={120} defaultValue={t?.tagline} hint="Shown under the name in the shop" />
    <label className="check"><input type="checkbox" name="active" defaultChecked={t?.active} /><span><b>On sale</b><br /><span className="soft">Leave this off until you have checked the design on your phone.</span></span></label>
    <details className="fold"><summary>More options</summary><div>
      <F id="description" label="Description"><textarea id="description" name="description" maxLength={600} defaultValue={t?.description} /></F>
      <div className="two"><F id="slug" label="Name in the web address" value={slug} onChange={e => { auto.current = false; setSlug(e.target.value); }} hint="English letters, numbers, hyphens" /><F id="mrp" label="Crossed-out price" type="number" min={0} step="0.01" inputMode="decimal" defaultValue={t?.mrp_paise ? t.mrp_paise / 100 : ''} hint="Only a price you really charged" /></div>
      <div className="two"><F id="validity_days" label="Days online after the wedding" type="number" min={1} max={365} defaultValue={t?.validity_days ?? 30} /><F id="sort" label="Position in shop" type="number" min={0} defaultValue={t?.sort ?? 100} hint="Lower numbers come first" /></div>
      <F id="ceremony_label" label="Word for the ceremony" value={word} onChange={e => setWord(e.target.value)} hint="Written before the time" />
      <F id="cover" label="Cover from a file" hint="JPG, PNG or WebP under 1.5 MB"><input id="cover" name="cover" type="file" accept="image/webp,image/jpeg,image/png" onChange={() => setShot(null)} /></F>
      <label className="check"><input type="checkbox" name="has_henna" checked={parts.henna} onChange={e => setParts({ ...parts, henna: e.target.checked })} /><span>Has a mylanchi night part</span></label><label className="check"><input type="checkbox" name="has_verse" checked={parts.verse} onChange={e => setParts({ ...parts, verse: e.target.checked })} /><span>Has a scripture verse</span></label></div></details></div>
    <End s={state} busy={busy} label={t ? 'Save' : 'Add template'} /></form>
    <aside ref={frame}>{html || t ? <><div className="phone"><div className="glass">{html ? <iframe srcDoc={html} title="Preview of the chosen file" sandbox={box} /> : <Frame src={`/frame/${t!.slug}?v=${stamp}`} title="Preview" sandbox={box} />}</div></div>
      <p className="soft small">Scroll to the best moment, then take the cover from it.</p><button type="button" className="btn line" onClick={() => frame.current?.querySelector('iframe')?.contentWindow?.postMessage('cover', '*')}>Use this moment as cover</button><p className="small" aria-live="polite">{note}</p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {(shot || t?.cover_url) && <div className="pic" style={{ width: 130 }}><img src={shot?.url ?? t!.cover_url!} alt="Cover now" /></div>}</> : <p className="soft">The preview appears here when you choose a file.</p>}</aside></div>;
}
export function SettingsForm({ s }: { s: Settings }) {
  const { state, busy, onSubmit } = useForm(saveSettings);
  return <form onSubmit={onSubmit} style={{ maxWidth: 640 }}><div style={{ display: 'grid', gap: 24, marginTop: 24 }}><F id="brand_name" label="Brand name" defaultValue={s.brand_name} maxLength={40} required hint="Changes the name everywhere on the site" />
    <div className="two"><F id="support_phone" label="Phone or WhatsApp" type="tel" defaultValue={s.support_phone} /><F id="support_email" label="Support email" type="email" defaultValue={s.support_email} /></div>
    <F id="business_name" label="Business or owner name" defaultValue={s.business_name} hint="Shown on the contact and terms pages, which Razorpay checks" /><F id="business_address" label="Business address"><textarea id="business_address" name="business_address" defaultValue={s.business_address} /></F>
    <F id="grace_days" label="Days before a finished site's data is deleted" type="number" min={0} max={365} defaultValue={s.grace_days} required /></div><End s={state} busy={busy} label="Save settings" /></form>;
}
