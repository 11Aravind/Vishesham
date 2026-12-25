import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Template } from './types';

const read = (f: string) => fs.readFile(path.join(process.cwd(), 'invites', f), 'utf8');
export const bridgeSource = () => read('bridge.js');
const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/** JSON that is safe inside a script tag. */
const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export async function renderInvite(t: Template, invite: Record<string, unknown>, o: { title?: string; description?: string; image?: string; url?: string; preview?: boolean } = {}) {
  const html = t.html || await read(`${t.engine}.html`);
  const boot = `window.INVITE=${json(invite)};` + (o.preview ? `try{if(location.hash.length>1)Object.assign(INVITE,JSON.parse(decodeURIComponent(location.hash.slice(1))))}catch{}` : '');
  const meta = o.title ? `<meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.description || '')}"><meta property="og:type" content="website">${o.url ? `<meta property="og:url" content="${esc(o.url)}">` : ''}${o.image ? `<meta property="og:image" content="${esc(o.image)}"><meta name="twitter:card" content="summary_large_image">` : ''}` : '';
  // Function replacements, so a "$&" in someone's text is never treated as a pattern.
  let out = html.replace(/<head[^>]*>/i, m => `${m}<meta name="robots" content="noindex">${meta}<script>${boot}</script>`);
  if (o.title) out = out.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${esc(o.title!)}</title>`);
  const bridge = await read('bridge.js'), at = out.toLowerCase().lastIndexOf('</body>');
  const tag = `<script>${bridge}</script>`;
  return at < 0 ? out + tag : out.slice(0, at) + tag + out.slice(at);
}
export const page = (body: string, status = 200, headers: Record<string, string> = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
