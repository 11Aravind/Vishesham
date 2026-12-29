import { getDesign, getTemplate } from '@/lib/cached';
import { one } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { page, renderInvite } from '@/lib/render';

/** Sample of one template, for iframes. The sandbox header keeps template code away from the shop's logins. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, q = new URL(req.url).searchParams, onSale = q.has('v') ? undefined : await getDesign(slug);
  // The admin preview adds ?v= and always reads the newest version.
  const t = onSale ? await getTemplate(onSale.id) : await one('templates', { slug });
  if (!t || (!t.active && !(await getUser())?.admin)) return page('Not found', 404);
  const play = q.has('play');
  return page(await renderInvite(t, play ? { autoplay: true } : {}, { preview: true }), 200, { ...(onSale && { 'cache-control': 'public, max-age=300, s-maxage=300, stale-while-revalidate=86400' }), 'content-security-policy': "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox; frame-ancestors 'self'" });
}
