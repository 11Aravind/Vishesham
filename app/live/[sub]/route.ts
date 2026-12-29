import { getSettings, getTemplate } from '@/lib/cached';
import { one } from '@/lib/db';
import { inviteUrl, PATH_LINKS, siteUrl } from '@/lib/env';
import { toInvite } from '@/lib/invite';
import { page, renderInvite, songPage } from '@/lib/render';

const quiet = (title: string, text: string) => `<!DOCTYPE html><html lang="ml"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta name="robots" content="noindex"><title>${title}</title><body style="margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;padding:24px;background:#9f1239;color:#fff;font:18px/1.6 'Noto Sans Malayalam',system-ui,sans-serif"><h1 style="margin:0;font-size:30px">${title}</h1><p>${text}</p></body></html>`;

export async function GET(_: Request, { params }: { params: Promise<{ sub: string }> }) {
  const { sub } = await params;
  const inv = await one('invitations', { subdomain: sub });
  if (!inv || inv.status === 'draft') return page(quiet('ഇവിടെ ക്ഷണമൊന്നുമില്ല', 'വിലാസം ഒന്നുകൂടി നോക്കൂ.'), 404);
  // Checked on every visit, so a site ends on time even if the daily clean-up is late.
  if (inv.status !== 'live' || !inv.expires_at || new Date(inv.expires_at) < new Date()) return page(quiet('ഈ ആഘോഷം കഴിഞ്ഞു', 'വന്നതിനും ആശംസിച്ചതിനും നന്ദി.'), 410);
  const [t, { brand_name }] = await Promise.all([getTemplate(inv.template_id), getSettings()]);
  if (!t) return page(quiet('ഇവിടെ ക്ഷണമൊന്നുമില്ല', ''), 404);
  const d = inv.details, data = toInvite(d, t, true);
  const cover = t.cover_url ? (t.cover_url.startsWith('/') ? siteUrl + t.cover_url.replace('.webp', '-share.jpg') : t.cover_url) : undefined;
  const head = { title: `${d.bride} ♥ ${d.groom}`, description: `${data.month} ${data.day}, ${d.venue} · ${brand_name}`, image: cover, url: inviteUrl(sub) };
  const html = await renderInvite(t, { ...data, live: true, link: head.url, ics: PATH_LINKS ? `/api/calendar?site=${sub}` : '/api/calendar', ...(PATH_LINKS && { rsvp: `/api/rsvp?site=${sub}` }) }, head);
  // On a shared address, the sandbox keeps template code away from the shop's logins.
  const sandbox = PATH_LINKS ? 'allow-scripts allow-popups allow-popups-to-escape-sandbox' : '';
  if (d.music?.kind === 'youtube') return page(songPage(html, { src: d.music.ref, start: d.music.start, end: d.music.end }, sandbox, head), 200, { 'x-frame-options': 'DENY' });
  return page(html, 200, { 'x-frame-options': 'DENY', ...(sandbox && { 'content-security-policy': `sandbox ${sandbox}` }) });
}
