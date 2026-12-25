'use client';
import { useEffect, useRef, useState } from 'react';
/** Shows the real design, shrunk to fit. Runs only while it is on screen, so a long shop page stays light. */
export function LiveThumb({ slug }: { slug: string }) {
  const box = useRef<HTMLSpanElement>(null), [on, setOn] = useState(false), [k, setK] = useState(.5);
  useEffect(() => { const e = box.current!; const io = new IntersectionObserver(([x]) => setOn(x.isIntersecting), { rootMargin: '80px' }), ro = new ResizeObserver(() => setK(e.clientWidth / 390)); io.observe(e); ro.observe(e); return () => { io.disconnect(); ro.disconnect(); }; }, []);
  return <span ref={box} style={{ position: 'absolute', inset: 0 }}>{on && <iframe src={`/frame/${slug}`} title="" tabIndex={-1} aria-hidden sandbox="allow-scripts" style={{ transform: `scale(${k})` }} />}</span>;
}
