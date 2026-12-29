import 'server-only';
import { unstable_cache, updateTag } from 'next/cache';
import { designs, getSettings as freshSettings, one } from './db';
import { isDemo } from './env';

/*
 * What every visitor sees the same, kept close to the server so a page does not wait for the database.
 * Admin saves clear it at once. A change made directly in Supabase shows within five minutes.
 * Anything about money or one customer must read lib/db instead.
 */
const keep = <A extends unknown[], R>(name: string, get: (...a: A) => Promise<R>) => isDemo ? get : unstable_cache(get, [name], { tags: ['shop'], revalidate: 300 });

export const getSettings = keep('settings', freshSettings);
/** The designs on sale, in shop order, without their page code. */
export const getDesigns = keep('designs', () => designs({ active: true }));
export const getDesign = async (slug: string) => (await getDesigns()).find(t => t.slug === slug);
/** One template with its page code, on sale or not. */
export const getTemplate = keep('template', async (id: string) => (await one('templates', { id })) ?? null);

/** Call after changing templates or settings, from a server action. */
export const shopChanged = () => updateTag('shop');
