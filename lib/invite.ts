import { z } from 'zod';
import type { Details, Template } from './types';

const line = (max: number, what: string) => z.string().trim().min(1, `Add ${what}`).max(max, `Keep ${what} under ${max} letters`);
/** Song files we take, and the type each one is stored as. The music bucket allows the same list and size. */
export const SONG_TYPES: Record<string, string> = { mp3: 'audio/mpeg', m4a: 'audio/mp4', aac: 'audio/aac', ogg: 'audio/ogg', wav: 'audio/wav' };
export const SONG_MAX = 15 * 1024 * 1024;
export const musicUrl = (ref: string) => `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/music/${ref}`;
/** The video id from any kind of YouTube link, or nothing. */
export const youtubeId = (v: string) => v.trim().match(/^(?:https?:\/\/)?(?:(?:www\.|m\.|music\.)?youtube\.com\/(?:watch\?(?:[^#]*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{11})(?![\w-])/)?.[1];
const musicSchema = z.object({ kind: z.enum(['file', 'youtube']), ref: z.string().max(100), name: z.string().max(80), start: z.number().min(0).max(36000), end: z.number().min(0).max(36000) })
  .refine(m => (m.kind === 'youtube' ? /^[\w-]{11}$/ : /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(mp3|m4a|aac|ogg|wav)$/).test(m.ref), 'Choose the song again')
  .refine(m => m.end === 0 || m.end > m.start, 'The song must end after it starts');

export const detailsSchema = z.object({
  bride: line(24, "the bride's name"),
  groom: line(24, "the groom's name"),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick the wedding date'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Pick the ceremony time'),
  brideParents: line(60, "the bride's parents"),
  brideHouse: z.string().trim().max(60),
  groomParents: line(60, "the groom's parents"),
  groomHouse: z.string().trim().max(60),
  venue: line(60, 'the venue'),
  area: line(80, 'the place'),
  mapUrl: z.string().trim().max(600).refine(v => v === '' || /^https:\/\/((www\.|maps\.)?google\.[a-z.]{2,6}\/|maps\.app\.goo\.gl\/|goo\.gl\/)/.test(v), 'Paste a Google Maps link that starts with https'),
  feast: z.string().trim().max(90),
  henna: z.string().trim().max(90),
  showVerse: z.boolean(),
  music: musicSchema.nullish(),
});
export const subdomainSchema = z.string().trim().toLowerCase().regex(/^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])$/, 'Use 3 to 40 English letters, numbers or hyphens').refine(s => !s.startsWith('xn--'), 'Choose another address');

export const emptyDetails: Details = { bride: '', groom: '', date: '', time: '', brideParents: '', brideHouse: '', groomParents: '', groomHouse: '', venue: '', area: '', mapUrl: '', feast: '', henna: '', showVerse: true, music: null };

const MONTHS = ['ജനുവരി', 'ഫെബ്രുവരി', 'മാർച്ച്', 'ഏപ്രിൽ', 'മേയ്', 'ജൂൺ', 'ജൂലൈ', 'ഓഗസ്റ്റ്', 'സെപ്റ്റംബർ', 'ഒക്ടോബർ', 'നവംബർ', 'ഡിസംബർ'];
const DAYS = ['ഞായറാഴ്ച', 'തിങ്കളാഴ്ച', 'ചൊവ്വാഴ്ച', 'ബുധനാഴ്ച', 'വ്യാഴാഴ്ച', 'വെള്ളിയാഴ്ച', 'ശനിയാഴ്ച'];
const part = (h: number) => h < 4 ? 'രാത്രി' : h < 12 ? 'രാവിലെ' : h < 16 ? 'ഉച്ചയ്ക്ക്' : h < 19 ? 'വൈകിട്ട്' : 'രാത്രി';

/** Wedding times are Indian time, wherever the server or the visitor is. */
export const eventAt = (d: Pick<Details, 'date' | 'time'>) => new Date(`${d.date}T${d.time}:00+05:30`);

/** The object every template receives as window.INVITE. Blank fields fall back to the template's own sample. */
export function toInvite(d: Details, t: Pick<Template, 'ceremony_label' | 'has_henna' | 'has_verse'>, final = false) {
  const out: Record<string, unknown> = {};
  const set = (k: string, v: string) => { if (v || final) out[k] = v; };
  set('one', d.bride); set('two', d.groom); set('venue', d.venue); set('area', d.area);
  if (/^\d{4}-\d{2}-\d{2}$/.test(d.date)) {
    const [y, m, day] = d.date.split('-').map(Number);
    out.month = `${y} ${MONTHS[m - 1]}`; out.day = String(day); out.week = DAYS[new Date(Date.UTC(y, m - 1, day)).getUTCDay()];
    out.when = eventAt({ date: d.date, time: d.time || '10:00' }).toISOString();
  }
  if (/^\d{2}:\d{2}$/.test(d.time)) {
    const [h, min] = d.time.split(':').map(Number);
    out.time = `${t.ceremony_label} ${part(h)} ${h % 12 || 12}:${String(min).padStart(2, '0')}`;
  }
  if (final || d.brideParents || d.groomParents) out.families = [['വധുവിന്റെ വീട്ടുകാർ', d.brideParents, d.brideHouse], ['വരന്റെ വീട്ടുകാർ', d.groomParents, d.groomHouse]];
  if (d.mapUrl) out.map = d.mapUrl;
  else if (d.venue || d.area) out.map = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${d.venue} ${d.area}`.trim());
  set('feast', d.feast);
  if (t.has_henna) set('henna', d.henna);
  if (t.has_verse) out.verse = d.showVerse;
  if (d.music) out.music = { kind: d.music.kind, src: d.music.kind === 'file' ? musicUrl(d.music.ref) : d.music.ref, start: d.music.start, end: d.music.end };
  return out;
}
export const suggestSubdomain = (d: Details) => [d.bride, d.groom].map(s => s.toLowerCase().replace(/[^a-z0-9]+/g, '')).filter(Boolean).join('-').slice(0, 40);
