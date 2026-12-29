'use client';
import { useEffect, useRef, useState } from 'react';
import { Frame } from './Frame';
/** Shows the real design, shrunk to fit. Waits until the page itself has loaded, and runs only while it is on screen, so the shop stays light. */
export function LiveThumb({ slug }: { slug: string }) {
  const box = useRef<HTMLSpanElement>(null), [on, setOn] = useState(false), [calm, setCalm] = useState(false), [k, setK] = useState(.5);
  useEffect(() => { const e = box.current!; const io = new IntersectionObserver(([x]) => setOn(x.isIntersecting), { rootMargin: '80px' }), ro = new ResizeObserver(() => setK(e.clientWidth / 390)); io.observe(e); ro.observe(e); return () => { io.disconnect(); ro.disconnect(); }; }, []);
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>;
    const soon = () => { id = setTimeout(() => setCalm(true), 300); };
    if (document.readyState === 'complete') soon(); else addEventListener('load', soon, { once: true });
    return () => { clearTimeout(id); removeEventListener('load', soon); };
  }, []);
  return <span ref={box} style={{ position: 'absolute', inset: 0 }}>{on && calm && <Frame src={`/frame/${slug}`} title="" tabIndex={-1} aria-hidden sandbox="allow-scripts" style={{ transform: `scale(${k})` }} />}</span>;
}
