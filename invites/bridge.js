/* Added to every invitation by the server. Handles what is the same in all templates. */
(() => {
  const W = window.INVITE || {}, $ = i => document.getElementById(i);
  for (const e of document.querySelectorAll('[data-part]')) if (W[e.dataset.part] === '' || W[e.dataset.part] === false) e.remove();
  if (W.live) document.querySelectorAll('[data-demo]').forEach(e => e.remove());

  /* Long names shrink to fit the screen */
  const fit = () => { for (const i of ['n1', 'n2']) { const e = $(i); if (!e || !e.getComputedTextLength) continue; e.style.fontSize = ''; const w = e.getComputedTextLength(); if (w > 375) e.style.fontSize = parseFloat(getComputedStyle(e).fontSize) * 375 / w + 'px'; } };
  fit(); document.fonts && document.fonts.ready.then(fit);

  /* Slow self-scroll for the shop window, until someone touches it */
  if (W.autoplay && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
    let on = true, y = 0, last = 0;
    for (const n of ['wheel', 'touchstart', 'pointerdown', 'keydown']) addEventListener(n, () => on = false, { passive: true });
    const go = t => { if (!on) return; const d = Math.min(50, t - (last || t)); last = t; const max = document.documentElement.scrollHeight - innerHeight; y += d * .22; if (y > max + 700) y = 0; scrollTo(0, Math.min(y, max)); requestAnimationFrame(go); };
    setTimeout(() => requestAnimationFrame(go), 3600);
  }

  /* Admin > Templates: hand the current picture back, to use as the cover */
  if (parent !== window && !W.live) addEventListener('message', e => {
    if (e.source !== parent || e.data !== 'cover') return;
    const c = [...document.querySelectorAll('canvas')].sort((a, b) => b.width * b.height - a.width * a.height)[0];
    let url = null; try { url = c && c.toDataURL('image/webp', .86); if (url && url.startsWith('data:image/png')) url = c.toDataURL('image/jpeg', .86); } catch {}
    parent.postMessage({ cover: url }, '*');
  });

  /* Replies: only on a paid, live site */
  const row = document.querySelector('[data-rsvp]'), yes = $('yes'), no = $('no'), reply = $('reply');
  if (!W.live || !row || !yes || !no) return;
  const name = document.createElement('input');
  name.id = 'guest'; name.placeholder = 'നിങ്ങളുടെ പേര്'; name.setAttribute('aria-label', 'നിങ്ങളുടെ പേര്'); name.maxLength = 60; name.autocomplete = 'name';
  name.style.cssText = 'display:block;width:min(100%,320px);height:52px;margin:24px auto 0;padding:0 16px;border-radius:8px;border:2px solid #ffffff80;background:#ffffff14;color:inherit;font:inherit;text-align:center';
  row.before(name);
  let key; try { key = localStorage.getItem('guest'); } catch {}
  if (!key) { key = Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12); try { localStorage.setItem('guest', key); } catch {} }
  let busy = false;
  const send = (attending, done) => async ev => {
    ev.stopImmediatePropagation(); ev.preventDefault();
    if (busy) return;
    if (!name.value.trim()) { reply.textContent = 'ആദ്യം നിങ്ങളുടെ പേര് എഴുതൂ.'; name.focus(); return; }
    busy = true; reply.textContent = 'അയയ്ക്കുന്നു…';
    try {
      const r = await fetch(W.rsvp || '/api/rsvp', { method: 'POST', headers: { 'content-type': W.rsvp ? 'text/plain' : 'application/json' }, body: JSON.stringify({ guest_key: key, name: name.value.trim(), guests: parseInt($('n')?.textContent || '1', 10) || 1, attending }) });
      if (!r.ok) throw 0;
      reply.textContent = done;
    } catch { reply.textContent = 'അയയ്ക്കാൻ പറ്റിയില്ല. ഒന്നുകൂടി ശ്രമിക്കൂ.'; }
    busy = false;
  };
  yes.addEventListener('click', send(true, 'സന്തോഷം! നിങ്ങളുടെ മറുപടി കിട്ടി.'), true);
  no.addEventListener('click', send(false, 'സാരമില്ല. അറിയിച്ചതിന് നന്ദി.'), true);
})();
