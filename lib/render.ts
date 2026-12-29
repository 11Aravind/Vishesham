import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { Template } from './types';

const read = (f: string) => fs.readFile(path.join(process.cwd(), 'invites', f), 'utf8');
export const bridgeSource = () => read('bridge.js');
const esc = (s: string) => s.replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
/** JSON that is safe inside a script tag. */
const json = (v: unknown) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

/**
 * Google's font list, written into the page. As a link, it holds back the whole design until a second website answers.
 * If Google does not answer us, the link simply stays.
 */
async function inlineFonts(html: string) {
  const links = [...new Set(html.match(/<link\b[^>]*\bhref=["']https:\/\/fonts\.googleapis\.com\/css2?\?[^"']+["'][^>]*>/gi) ?? [])].filter(l => /\brel=["']?stylesheet/i.test(l)).slice(0, 4);
  const css = await Promise.all(links.map(async l => {
    try {
      const url = l.match(/href=["']([^"']+)/i)![1].replace(/&amp;/g, '&');
      // Google sends the small woff2 files only to browsers it knows.
      const r = await fetch(url, { headers: { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' }, next: { revalidate: 86400 }, signal: AbortSignal.timeout(2000) });
      const text = r.ok ? await r.text() : '';
      return text.includes('@font-face') && !/<\/style/i.test(text) ? text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ') : '';
    } catch { return ''; }
  }));
  return links.reduce((out, l, i) => css[i] ? out.replaceAll(l, () => `<style>${css[i]}</style>`) : out, html);
}

type Head = { title?: string; description?: string; image?: string; url?: string };
const tags = (o: Head) => o.title ? `<meta property="og:title" content="${esc(o.title)}"><meta property="og:description" content="${esc(o.description || '')}"><meta property="og:type" content="website">${o.url ? `<meta property="og:url" content="${esc(o.url)}">` : ''}${o.image ? `<meta property="og:image" content="${esc(o.image)}"><meta name="twitter:card" content="summary_large_image">` : ''}` : '';

export async function renderInvite(t: Template, invite: Record<string, unknown>, o: Head & { preview?: boolean } = {}) {
  const html = await inlineFonts(t.html || await read(`${t.engine}.html`));
  const boot = `window.INVITE=${json(invite)};` + (o.preview ? `try{if(location.hash.length>1)Object.assign(INVITE,JSON.parse(decodeURIComponent(location.hash.slice(1))))}catch{}` : '');
  // A phone shows no scrollbar, so the phone-shaped previews don't either. They still scroll.
  const meta = tags(o) + (o.preview ? '<style>html,body{scrollbar-width:none!important}html::-webkit-scrollbar,body::-webkit-scrollbar{display:none!important}</style>' : '');
  // Function replacements, so a "$&" in someone's text is never treated as a pattern.
  let out = html.replace(/<head[^>]*>/i, m => `${m}<meta name="robots" content="noindex">${meta}<script>${boot}</script>`);
  if (o.title) out = out.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${esc(o.title!)}</title>`);
  const bridge = await read('bridge.js'), at = out.toLowerCase().lastIndexOf('</body>');
  const tag = `<script>${bridge}</script>`;
  return at < 0 ? out + tag : out.slice(0, at) + tag + out.slice(at);
}
/**
 * An invitation with a YouTube song. YouTube's player does not start inside a sandboxed page, and anything a sandboxed page
 * opens is sandboxed too. So this thin page of our own holds the player, with the whole invitation in a frame below it.
 */
export function songPage(html: string, song: { src: string; start: number; end: number }, sandbox: string, o: Head) {
  return `<!DOCTYPE html><html lang="ml"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex"><meta name="referrer" content="strict-origin-when-cross-origin"><title>${esc(o.title || '')}</title>${tags(o)}
<style>html,body{margin:0;height:100%;overflow:hidden;background:#111}#card{position:fixed;inset:0;width:100%;height:100%;border:0}#tube{position:fixed;right:14px;bottom:calc(74px + env(safe-area-inset-bottom));width:200px;height:200px;border-radius:14px;overflow:hidden;background:#000;box-shadow:0 6px 24px #0008}#tube.off{visibility:hidden;pointer-events:none}#tube iframe{display:block;width:100%;height:100%;border:0}</style></head>
<body><iframe id="card" title="${esc(o.title || '')}"${sandbox && ` sandbox="${sandbox}"`}></iframe><div id="tube" class="off"><div id="spot"></div></div>
<script>(() => {
  const S = ${json({ videoId: song.src, startSeconds: song.start, ...(song.end ? { endSeconds: song.end } : {}) })}, card = document.getElementById('card'), box = document.getElementById('tube');
  let player, ready = false, want = false;
  const tell = playing => card.contentWindow.postMessage({ playing }, '*');
  const play = () => { want = true; if (ready) { box.classList.remove('off'); player.playVideo(); tell(true); } }, stop = () => { want = false; if (ready) player.pauseVideo(); box.classList.add('off'); tell(false); };
  addEventListener('message', e => { if (e.source !== card.contentWindow || !e.data) return; if (e.data.song === 'play') play(); if (e.data.song === 'stop') stop(); });
  card.addEventListener('load', () => card.focus());
  // Only once the frame has a size: designs measure the screen as they start.
  const fill = () => { if (!card.clientWidth || !card.clientHeight) return requestAnimationFrame(fill); card.srcdoc = ${json(html)}; };
  requestAnimationFrame(fill);
  window.onYouTubeIframeAPIReady = () => { player = new YT.Player('spot', { width: '100%', height: '100%', videoId: S.videoId, playerVars: { playsinline: 1, rel: 0, start: Math.floor(S.startSeconds) }, events: {
    onReady: () => { ready = true; player.cueVideoById(S); if (want) play(); },
    onStateChange: e => { if (e.data === 1) tell(true); if (e.data === 2) tell(false); if (e.data === 0 && want) player.loadVideoById(S); },
    onError: () => { box.remove(); ready = false; tell(null); }
  } }); };
  document.addEventListener('visibilitychange', () => { if (!ready || !want) return; if (document.hidden) player.pauseVideo(); else player.playVideo(); });
})();</script><script async src="https://www.youtube.com/iframe_api"></script></body></html>`;
}
export const page = (body: string, status = 200, headers: Record<string, string> = {}) => new Response(body, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers } });
