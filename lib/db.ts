import 'server-only';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { hasSupabase, isDemo } from './env';
import { demo } from './demo';
import type { Design, Invitation, Payment, Rsvp, Settings, Template } from './types';

export type Tables = { templates: Template; invitations: Invitation; payments: Payment; rsvps: Rsvp; settings: Settings };
export type Table = keyof Tables;
export type Op = { lt?: string; gt?: string; in?: (string | number)[] };
export type Where<T> = { [K in keyof T]?: T[K] | Op };
export type Opts<T> = { order?: keyof T & string; desc?: boolean; limit?: number; columns?: string };
export const isOp = (v: unknown): v is Op => typeof v === 'object' && v !== null && ('lt' in v || 'gt' in v || 'in' in v);
export class Taken extends Error {}

export interface Db {
  select<K extends Table>(t: K, w?: Where<Tables[K]>, o?: Opts<Tables[K]>): Promise<Tables[K][]>;
  insert<K extends Table>(t: K, row: Partial<Tables[K]>): Promise<Tables[K]>;
  /** Returns only the rows that matched and changed. */
  update<K extends Table>(t: K, w: Where<Tables[K]>, patch: Partial<Tables[K]>): Promise<Tables[K][]>;
  remove<K extends Table>(t: K, w: Where<Tables[K]>): Promise<number>;
}

let client: SupabaseClient | undefined;
export const service = () => client ??= createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SECRET_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });

/* eslint-disable @typescript-eslint/no-explicit-any */
function filter(q: any, w: object = {}) {
  for (const [k, v] of Object.entries(w)) {
    if (v === undefined) continue;
    if (isOp(v)) { if (v.lt !== undefined) q = q.lt(k, v.lt); if (v.gt !== undefined) q = q.gt(k, v.gt); if (v.in !== undefined) q = q.in(k, v.in); }
    else q = v === null ? q.is(k, null) : q.eq(k, v);
  }
  return q;
}
const check = ({ data, error }: any) => { if (error) { if (error.code === '23505') throw new Taken(error.message); throw new Error(`Database: ${error.message}`); } return data; };

const live: Db = {
  async select(t, w, o = {}) {
    const rows: any[] = [], page = 1000;
    for (let from = 0; ; from += page) {
      const size = Math.min(page, (o.limit ?? Infinity) - rows.length);
      let q = filter(service().from(t).select(o.columns ?? '*'), w);
      if (o.order) q = q.order(o.order, { ascending: !o.desc });
      const data = check(await q.order('id').range(from, from + size - 1));
      rows.push(...data);
      if (data.length < size || rows.length >= (o.limit ?? Infinity)) return rows;
    }
  },
  async insert(t, row) { return check(await service().from(t).insert(row as any).select().single()); },
  async update(t, w, patch) { return check(await filter(service().from(t).update(patch as any), w).select()); },
  async remove(t, w) { return check(await filter(service().from(t).delete(), w).select('id')).length; },
};

const missing = new Proxy({}, { get: () => () => { throw new Error('Supabase keys are missing. Fill in .env.local (see .env.example).'); } }) as Db;
export const db: Db = hasSupabase ? live : isDemo ? demo : missing;
export const one = async <K extends Table>(t: K, w: Where<Tables[K]>) => (await db.select(t, w, { limit: 1 }))[0] as Tables[K] | undefined;
export const getSettings = async (): Promise<Settings> => (await one('settings', { id: 1 })) ?? { id: 1, brand_name: 'Vishesham', support_email: '', support_phone: '', business_name: '', business_address: '', grace_days: 14 };

const DESIGN = 'id,slug,name,category,tagline,description,price_paise,mrp_paise,validity_days,ceremony_label,has_henna,has_verse,engine,cover_url,active,sort,created_at';
/** Every template without its page code. The code can be megabytes, so lists must never load it. */
export const designs = async (w: Where<Template> = {}): Promise<Design[]> => (await db.select('templates', w, { order: 'sort', columns: DESIGN })).map(({ html: _, ...t }) => t);
