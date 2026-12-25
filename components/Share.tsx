'use client';
import { useState } from 'react';
export function Share({ url, text }: { url: string; text: string }) {
  const [done, setDone] = useState('');
  return <div className="acts"><a className="btn" href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`} target="_blank" rel="noopener">Share on WhatsApp</a>
    <button className="btn line" onClick={() => navigator.clipboard.writeText(url).then(() => setDone('Copied'), () => setDone('Copy it from the address above'))}>{done || 'Copy link'}</button><a className="btn line" href={url} target="_blank" rel="noopener">Open site</a></div>;
}
