'use client';
import { useEffect, useRef, useState } from 'react';
import { songUpload } from '@/app/actions';
import { musicUrl, SONG_MAX, SONG_TYPES, youtubeId } from '@/lib/invite';
import type { Music } from '@/lib/types';

/* eslint-disable @typescript-eslint/no-explicit-any */
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const BLOCKED = 'The owner of this video does not let it play on other websites. Try another video of the same song, or upload the song.';

let api: Promise<any> | undefined;
/** YouTube's own player script. Loaded only after someone pastes a link. */
const youtube = () => api ??= new Promise((ok, no) => {
  const w = window as any; if (w.YT?.Player) return ok(w.YT);
  w.onYouTubeIframeAPIReady = () => ok(w.YT);
  const s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.onerror = () => { api = undefined; s.remove(); no(new Error('YouTube did not load')); }; document.head.append(s);
});
const lengthOf = (file: File) => new Promise<number>((ok, no) => {
  const a = new Audio(), url = URL.createObjectURL(file), end = () => URL.revokeObjectURL(url);
  a.preload = 'metadata'; a.onloadedmetadata = () => { end(); ok(a.duration); }; a.onerror = () => { end(); no(new Error('not a song')); }; a.src = url;
});

export function Song({ value, error, onChange, next }: { value?: Music | null; error?: string; onChange: (m: Music | null) => void; next: string }) {
  const [link, setLink] = useState(''), [note, setNote] = useState(''), [login, setLogin] = useState(false), [sent, setSent] = useState<number | null>(null);

  async function choose(file?: File) {
    if (!file) return;
    setNote(''); setLogin(false);
    const byName = file.name.split('.').pop()!.toLowerCase(), ext = byName in SONG_TYPES ? byName : Object.keys(SONG_TYPES).find(k => SONG_TYPES[k] === file.type);
    if (!ext) return setNote('Choose an MP3, M4A, AAC, OGG or WAV file');
    if (file.size > SONG_MAX) return setNote('This file is over 15 MB. Choose a smaller one, such as an MP3.');
    if (!await lengthOf(file).catch(() => 0)) return setNote('This file does not play as a song. Choose another one.');
    setSent(0);
    try {
      const r = await songUpload(ext, file.size);
      if (r.login) return setLogin(true);
      if (!r.url || !r.ref) return setNote(r.message ?? 'The upload did not start. Try again.');
      await new Promise<void>((ok, no) => {
        const x = new XMLHttpRequest(); x.open('PUT', r.url!); x.setRequestHeader('content-type', SONG_TYPES[ext]); x.setRequestHeader('cache-control', 'max-age=31536000');
        x.upload.onprogress = e => setSent(Math.round(e.loaded / e.total * 100)); x.onload = () => x.status < 300 ? ok() : no(new Error(String(x.status))); x.onerror = () => no(new Error('network')); x.send(file);
      });
      onChange({ kind: 'file', ref: r.ref, name: file.name.replace(/\.[^.]+$/, '').slice(0, 80), start: 0, end: 0 });
    } catch { setNote('The upload stopped. Check your connection and try again.'); }
    finally { setSent(null); }
  }
  function paste(v: string) {
    setLink(v); setNote('');
    const id = youtubeId(v); if (id) { onChange({ kind: 'youtube', ref: id, name: '', start: 0, end: 0 }); setLink(''); }
  }

  return <div className="part"><h2>Add a song</h2><p className="soft">Optional. It starts when a guest first taps the invitation, and they can stop it any time.</p>
    {value ? <Trim key={value.ref} m={value} onChange={onChange} onBlocked={() => { onChange(null); setNote(BLOCKED); }} /> : <>
      <div className="drop"><b>From your phone or computer</b>
        <label className={`btn line pick${sent === null ? '' : ' busy'}`}>{sent === null ? 'Choose a song' : `Uploading ${sent}%`}<input type="file" accept="audio/*,.mp3,.m4a,.aac,.ogg,.wav" disabled={sent !== null} onChange={e => { choose(e.target.files?.[0]); e.target.value = ''; }} /></label>
        <span className="soft small">MP3, M4A, AAC, OGG or WAV, up to 15 MB. Best for music in the background.</span></div>
      <div><label htmlFor="yt">Or paste a YouTube link</label>
        <input id="yt" type="url" inputMode="url" value={link} placeholder="https://youtu.be/…" onChange={e => paste(e.target.value)} onBlur={() => link && setNote('That is not a YouTube video link. In YouTube, tap Share, then Copy link.')} />
        <p className="hint">Guests see a small YouTube player in the corner while it plays. YouTube requires that.</p></div></>}
    <p className="hint err" role="status">{login ? <>Log in first, then choose the song again. What you typed is kept. <a href={`/login?next=${encodeURIComponent(next)}`}>Log in</a></> : note || error}</p>
  </div>;
}

/** Plays the song and picks where it starts and ends. An end of 0 means "to the end". */
function Trim({ m, onChange, onBlocked }: { m: Music; onChange: (m: Music | null) => void; onBlocked: () => void }) {
  const [len, setLen] = useState(0), [on, setOn] = useState(false), [bad, setBad] = useState('');
  const box = useRef<HTMLDivElement>(null), audio = useRef<HTMLAudioElement | null>(null), yt = useRef<any>(null), now = useRef(m), blocked = useRef(onBlocked);
  useEffect(() => { now.current = m; blocked.current = onBlocked; });

  useEffect(() => {
    let gone = false;
    const past = (t: number) => now.current.end > 0 && t >= now.current.end;
    if (m.kind === 'file') {
      const a = audio.current = new Audio(musicUrl(m.ref)); a.preload = 'metadata';
      a.onloadedmetadata = () => setLen(a.duration); a.onplay = () => setOn(true); a.onpause = () => setOn(false);
      a.ontimeupdate = () => { if (past(a.currentTime)) a.pause(); };
      a.onerror = () => setBad('This song is no longer here. Remove it and choose it again.');
      return () => { a.onerror = a.onpause = null; a.pause(); a.src = ''; };
    }
    const spot = document.createElement('div'); box.current!.replaceChildren(spot);
    let tick: ReturnType<typeof setInterval> | undefined;
    youtube().then(YT => {
      if (gone) return;
      const p = new YT.Player(spot, { videoId: m.ref, width: '100%', height: '100%', playerVars: { playsinline: 1, rel: 0 }, events: {
        onReady: () => { yt.current = p; tick = setInterval(() => { const d = p.getDuration?.(); if (d) setLen(d); if (p.getPlayerState?.() === 1 && past(p.getCurrentTime())) p.pauseVideo(); }, 300); },
        onStateChange: (e: any) => setOn(e.data === 1 || e.data === 3),
        onError: (e: any) => e.data === 101 || e.data === 150 ? blocked.current() : setBad('YouTube could not open this video. Remove it and try another link.'),
      } });
    }).catch(() => setBad('YouTube did not load. Check your connection and try again.'));
    return () => { gone = true; clearInterval(tick); yt.current?.destroy?.(); yt.current = null; };
  }, [m.kind, m.ref]);

  const playAt = (t: number) => { if (audio.current) { audio.current.currentTime = t; audio.current.play().catch(() => {}); } else if (yt.current) { yt.current.seekTo(t, true); yt.current.playVideo(); } };
  const stop = () => { audio.current?.pause(); yt.current?.pauseVideo?.(); };
  const max = Math.floor(len), end = m.end || max, gap = Math.min(5, max);
  const from = (v: number) => onChange({ ...m, start: Math.max(0, Math.min(v, end - gap)) }), to = (v: number) => { const e = Math.max(v, m.start + gap); onChange({ ...m, end: e >= max ? 0 : e }); };

  return <div className="song">
    <div className="head"><b>{m.kind === 'file' ? m.name || 'Your song' : 'YouTube song'}</b><button type="button" className="link" onClick={() => onChange(null)}>Remove</button></div>
    {m.kind === 'youtube' && <div className="tube" ref={box} />}
    {bad ? <p className="hint err" role="alert">{bad}</p> : !len ? <p className="soft">Loading the song…</p> : <>
      <div className="cut" style={{ '--a': `${m.start / max * 100}%`, '--b': `${end / max * 100}%` } as React.CSSProperties} />
      <div className="two">
        <div><label htmlFor="from">Starts at {clock(m.start)}</label><input id="from" type="range" min={0} max={max} value={m.start} aria-valuetext={clock(m.start)} onChange={e => from(+e.target.value)} /></div>
        <div><label htmlFor="to">Ends at {clock(end)}</label><input id="to" type="range" min={0} max={max} value={end} aria-valuetext={clock(end)} onChange={e => to(+e.target.value)} /></div>
      </div>
      <div className="acts"><button type="button" className="btn mini" onClick={() => on ? stop() : playAt(m.start)}>{on ? 'Stop' : 'Play this part'}</button><button type="button" className="btn line mini" onClick={() => playAt(Math.max(m.start, end - 5))}>Hear the ending</button></div>
      <p className="hint">Guests hear {clock(end - m.start)} of the song, then it starts again.</p></>}
  </div>;
}
