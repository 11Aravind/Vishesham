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

/* The same extras for every design: a map pin and a calendar button beside the venue link, and the couple's song */
(() => {
  const I = window.INVITE || {}, live = I.live === true, link = document.getElementById('vL');
  const said = id => (document.getElementById(id)?.textContent || '').trim();
  // In the shop there is no customer yet, so the date comes from the sample written in the design.
  const when = I.when || (!live && [...document.scripts].map(s => s.textContent.match(/\bwhen:\s*['"]([^'"]+)['"]/)?.[1]).find(Boolean));
  const D = { when, one: I.one || said('n1'), two: I.two || said('n2'), venue: I.venue || said('vN'), area: I.area || said('vA') };
  const coin = art => `<span aria-hidden="true" style="flex:none;display:grid;place-items:center;width:34px;height:34px;margin:0 10px 0 -14px;border-radius:50%;background:#fff"><svg viewBox="0 0 24 24" width="24" height="24">${art}</svg></span>`;

  if (link) {
    const text = link.textContent.trim(), day = new Date(D.when), row = 'margin-left:5px;margin-right:5px';
    link.innerHTML = coin('<clipPath id="pinShape"><path d="M12 1.500a7.600 7.600 0 0 0-7.600 7.600c0 5 4.700 7.400 6.700 12.700.300.900 1.500.900 1.800 0 2-5.300 6.700-7.700 6.700-12.700A7.600 7.600 0 0 0 12 1.500Z"/></clipPath><g clip-path="url(#pinShape)"><path fill="#34a853" d="M0 0h24v24H0z"/><path fill="#4285f4" d="M12 9 22-3v14Z"/><path fill="#1a73e8" d="M12 9 2 0h9l6 3Z"/><path fill="#ea4335" d="M12 9 2 0v13l3 2Z"/><path fill="#fbbc04" d="m12 9-9 9 5 4 9-9Z"/></g><circle cx="12" cy="9.100" r="2.900" fill="#fff"/>');
    link.append(text); link.style.cssText += row;

    if (when && !isNaN(day)) {
      const cal = link.cloneNode(false), z = d => d.toISOString().replace(/[-:]|\.\d{3}/g, ''), apple = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
      cal.id = 'cal';
      cal.innerHTML = coin('<rect x="3" y="4.500" width="18" height="16.500" rx="3" fill="#fff" stroke="#3c4a5c" stroke-width="1.700"/><path d="M3 9.500V7.500a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v2Z" fill="#d93a3a" stroke="#3c4a5c" stroke-width="1.700"/><path d="M8 2.500v4M16 2.500v4" stroke="#3c4a5c" stroke-width="1.900" stroke-linecap="round"/><path d="M12 12v6M9 15h6" stroke="#d93a3a" stroke-width="2" stroke-linecap="round"/>');
      cal.append('കലണ്ടറിൽ ചേർക്കാം');
      cal.style.cssText = row + ';background:none;color:inherit;box-shadow:inset 0 0 0 2px currentColor';
      // Apple phones and computers open a calendar file; everyone else gets Google Calendar, already filled in.
      cal.href = live && I.ics && apple ? I.ics : 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: `${D.one} ♥ ${D.two}`, dates: `${z(day)}/${z(new Date(+day + 108e5))}`, ctz: 'Asia/Kolkata', location: [D.venue, D.area].filter(Boolean).join(', '), ...(I.link && { details: I.link }) });
      link.after(cal);
      const p = link.parentElement; if (getComputedStyle(p).display === 'flex') { p.style.flexWrap = 'wrap'; p.style.gap = '12px 0'; }
    }
  }

  const M = I.music; if (!M || !M.src) return;
  const btn = document.createElement('button'), tube = M.kind === 'youtube';
  btn.id = 'bgm'; btn.type = 'button';
  btn.style.cssText = 'position:fixed;z-index:50;right:14px;bottom:calc(14px + env(safe-area-inset-bottom));width:50px;height:50px;padding:0;border:0;border-radius:50%;display:grid;place-items:center;background:#fff;color:#26121a;box-shadow:0 3px 14px #0006;cursor:pointer';
  const show = on => { btn.setAttribute('aria-label', on ? 'പാട്ട് നിർത്തൂ' : 'പാട്ട് കേൾക്കൂ'); btn.innerHTML = `<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="${on ? 'M6 5h4v14H6zM14 5h4v14h-4z' : 'M20 3v12.500a3.300 3.300 0 1 1-2-3V7.500L10 9.200v8.600a3.300 3.300 0 1 1-2-3V6Z'}"/></svg>`; };
  show(false); document.body.append(btn);
  let play, stop, on = false;

  if (tube) {
    // YouTube refuses to run inside this protected page, so the page around it holds the player. See songPage in lib/render.ts.
    const tell = song => parent.postMessage({ song }, '*');
    play = () => { tell('play'); return new Promise(() => {}); }; stop = () => tell('stop');
    addEventListener('message', e => { if (e.source !== parent || !e.data || !('playing' in e.data)) return; if (e.data.playing === null) return btn.remove(); show(on = e.data.playing); if (on) quiet(); });
    if (!live) play = async () => { const n = document.createElement('p'); n.setAttribute('role', 'status'); n.textContent = 'യൂട്യൂബ് പാട്ട് നിങ്ങളുടെ സൈറ്റിൽ ഇവിടെ കേൾക്കാം'; n.style.cssText = 'position:fixed;z-index:50;right:14px;bottom:76px;max-width:220px;margin:0;padding:10px 14px;border-radius:12px;background:#fff;color:#26121a;font-size:15px;line-height:1.4;box-shadow:0 3px 14px #0006'; btn.before(n); setTimeout(() => n.remove(), 3500); };
  } else {
    const a = new Audio(); a.preload = live ? 'auto' : 'none'; a.src = M.src;
    let fresh = true;
    const top = () => { a.currentTime = M.start || 0; };
    a.addEventListener('loadedmetadata', () => { if (fresh) { fresh = false; top(); } });
    a.addEventListener('timeupdate', () => { if (M.end && a.currentTime >= M.end) top(); });
    a.addEventListener('ended', () => { top(); a.play().catch(() => {}); });
    a.addEventListener('play', () => show(on = true)); a.addEventListener('pause', () => show(on = false));
    a.addEventListener('error', () => btn.remove());
    play = () => a.play(); stop = () => a.pause();
    // Silent while the guest is in another app, and back when they return.
    let was = false; document.addEventListener('visibilitychange', () => { if (document.hidden) { was = on; a.pause(); } else if (was) a.play().catch(() => {}); });
  }

  /* Browsers allow sound only after a tap, so a live invitation starts the song at the guest's first one */
  const kinds = ['click', 'touchend', 'keydown'], own = '#flute,#song,[data-sound]';
  const first = e => { if (btn.contains(e.target) || e.target.closest?.(own)) return; play().then(quiet, () => {}); };
  const quiet = () => kinds.forEach(k => removeEventListener(k, first, true));
  if (live) kinds.forEach(k => addEventListener(k, first, { capture: true, passive: true }));
  btn.addEventListener('click', () => { quiet(); if (on) stop(); else play().catch(() => {}); });
  // A design with its own instrument gets the room to itself.
  addEventListener('pointerdown', e => { if (e.target.closest?.(own)) { quiet(); if (on) stop(); } }, true);
})();
