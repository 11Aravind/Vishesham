import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { Taken, isOp, type Db } from './db';

/* A small file-based stand-in for Supabase, so the site runs before any keys exist. Development only. */
const file = path.join(process.cwd(), '.demo-data.json');
type Row = Record<string, any>;
const T = (slug: string, name: string, category: string, tagline: string, description: string, ceremony_label: string, engine: string, sort: number, x: Row = {}) =>
  ({ id: `demo-${slug}`, slug, name, category, tagline, description, price_paise: 149900, mrp_paise: null, validity_days: 30, ceremony_label, has_henna: false, has_verse: false, engine, html: null, cover_url: `/covers/${slug}.webp`, active: true, sort, created_at: new Date().toISOString(), ...x });
const seed = (): Record<string, Row[]> => ({
  templates: [
    T('ambalam', 'Ambalam', 'hindu', 'Night turns to dawn at the temple gate', 'Names appear in a blue night sky. Guests walk a lamp-lit path, the temple doors open, and the date waits in the courtyard. Then kasavu, sadya on a leaf, and a countdown.', 'താലികെട്ട്', 'temple', 1),
    T('kayal-palli', 'Kayal Palli', 'christian', 'By boat across the backwaters to church', 'A boat crosses the water to a white church. Inside, stained glass colours the floor and the altar veil parts after the date. Then the minnu, a three-tier cake, and a countdown.', 'മിന്നുകെട്ട്', 'church', 2, { has_verse: true }),
    T('noor', 'Noor', 'muslim', 'Lanterns lead over the water to the masjid', 'A crescent, a lantern-lit pool, and carved doors that slide open. A great star unfolds after the date. Then mylanchi that draws itself, biryani, and a countdown.', 'നിക്കാഹ്', 'nikah', 3, { has_verse: true, has_henna: true }),
  ],
  invitations: [], payments: [], rsvps: [],
  settings: [{ id: 1, brand_name: 'Vishesham', support_email: '', support_phone: '', business_name: '', business_address: '', grace_days: 14 }],
});
const read = (): Record<string, Row[]> => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return seed(); } };
const write = (d: Record<string, Row[]>) => fs.writeFileSync(file, JSON.stringify(d));
const match = (r: Row, w: Row = {}) => Object.entries(w).every(([k, v]) => v === undefined || (isOp(v) ? r[k] != null && (v.lt === undefined || r[k] < v.lt) && (v.gt === undefined || r[k] > v.gt) && (!v.in || v.in.includes(r[k])) : r[k] === v));
const unique: Record<string, string[]> = { templates: ['slug'], invitations: ['subdomain'], payments: ['order_id'] };
const blank: Record<string, Row> = {
  invitations: { status: 'draft', first_event_at: null, published_at: null, expires_at: null }, payments: { status: 'created', payment_id: null, checkout_url: null, checkout_expires_at: null, paid_at: null },
  templates: { mrp_paise: null, engine: null, html: null, cover_url: null },
};
const clash = (rows: Row[], t: string, row: Row, self?: Row) => (unique[t] ?? []).some(k => row[k] !== undefined && rows.some(r => r !== self && r[k] === row[k]));

export const demo = {
  async select(t: string, w: Row, o: Row = {}) {
    let r = read()[t].filter(x => match(x, w));
    if (o.order) r = r.sort((a, b) => (a[o.order] < b[o.order] ? -1 : a[o.order] > b[o.order] ? 1 : 0) * (o.desc ? -1 : 1));
    return o.limit ? r.slice(0, o.limit) : r;
  },
  async insert(t: string, row: Row) {
    const d = read(); if (clash(d[t], t, row)) throw new Taken('taken');
    const now = new Date().toISOString(), full = { id: randomUUID(), created_at: now, updated_at: now, ...blank[t], ...row }; d[t].push(full); write(d); return full;
  },
  async update(t: string, w: Row, patch: Row) {
    const d = read(), hit = d[t].filter(x => match(x, w)); for (const x of hit) { if (clash(d[t], t, patch, x)) throw new Taken('taken'); Object.assign(x, patch); } write(d); return hit;
  },
  async remove(t: string, w: Row) {
    const d = read(), gone = d[t].filter(x => match(x, w)); d[t] = d[t].filter(x => !gone.includes(x));
    if (t === 'invitations') { const ids = gone.map(x => x.id); d.rsvps = d.rsvps.filter(r => !ids.includes(r.invitation_id)); d.payments.forEach(p => { if (ids.includes(p.invitation_id)) p.invitation_id = null; }); }
    write(d); return gone.length;
  },
} as unknown as Db;
