import { one } from '@/lib/db';
import { inviteUrl, PATH_LINKS, ROOT_DOMAIN } from '@/lib/env';

const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, '');
const text = (s: string) => s.replace(/[\\;,]/g, c => '\\' + c).replace(/\r?\n/g, '\\n');
/** Calendar files allow 75 bytes on a line, and a Malayalam letter takes 3. */
const fold = (s: string) => { let out = '', n = 0; for (const c of s) { const b = Buffer.byteLength(c); if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; } return out; };

/** The wedding as a calendar file, for iPhone, Mac and Outlook. Shows only what the public invitation already shows. */
export async function GET(req: Request) {
  const host = (req.headers.get('host') || '').toLowerCase();
  const site = host.endsWith('.' + ROOT_DOMAIN) ? host.slice(0, -ROOT_DOMAIN.length - 1) : PATH_LINKS ? new URL(req.url).searchParams.get('site') : null;
  const inv = site ? await one('invitations', { subdomain: site, status: 'live' }) : undefined;
  if (!inv || !inv.expires_at || new Date(inv.expires_at) < new Date()) return new Response('Not found', { status: 404 });
  const d = inv.details, at = new Date(inv.event_at), url = inviteUrl(inv.subdomain);
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Vishesham//Invitation//ML', 'METHOD:PUBLISH', 'BEGIN:VEVENT', `UID:${inv.id}@vishesham`, `DTSTAMP:${stamp(new Date(inv.updated_at))}`, `DTSTART:${stamp(at)}`, `DTEND:${stamp(new Date(+at + 3 * 36e5))}`,
    `SUMMARY:${text(`${d.bride} ♥ ${d.groom}`)}`, `LOCATION:${text([d.venue, d.area].filter(Boolean).join(', '))}`, `DESCRIPTION:${text(url)}`, `URL:${url}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Reminder', 'TRIGGER:-P1D', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
  return new Response(lines.map(fold).join('\r\n') + '\r\n', { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'inline; filename="wedding.ics"', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' } });
}
