import { Frame } from './Frame';
export function Phone({ src, title }: { src: string; title: string }) {
  return <div className="phone"><div className="glass"><Frame key={src} src={src} title={title} sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" /></div></div>;
}
