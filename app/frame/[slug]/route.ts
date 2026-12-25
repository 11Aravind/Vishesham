import { one } from '@/lib/db';
import { getUser } from '@/lib/auth';
import { page, renderInvite } from '@/lib/render';

/** Sample of one template, for iframes. The sandbox header keeps template code away from the shop's logins. */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const t = await one('templates', { slug: (await params).slug });
  if (!t || (!t.active && !(await getUser())?.admin)) return page('Not found', 404);
  const play = new URL(req.url).searchParams.has('play');
  return page(await renderInvite(t, play ? { autoplay: true } : {}, { preview: true }), 200, { 'content-security-policy': "sandbox allow-scripts allow-popups allow-popups-to-escape-sandbox; frame-ancestors 'self'" });
}
