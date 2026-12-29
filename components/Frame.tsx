'use client';
import { useEffect, useRef, useState, type IframeHTMLAttributes } from 'react';
/** A frame that opens its page only once it has a size. Designs measure the screen as they start, and break if it is zero. */
export function Frame({ src, title, ...x }: IframeHTMLAttributes<HTMLIFrameElement>) {
  const el = useRef<HTMLIFrameElement>(null), [sized, setSized] = useState(false);
  useEffect(() => { const e = el.current!, ro = new ResizeObserver(() => { if (e.clientWidth && e.clientHeight) { setSized(true); ro.disconnect(); } }); ro.observe(e); return () => ro.disconnect(); }, []);
  return <iframe ref={el} title={title} {...x} src={sized ? src : undefined} />;
}
