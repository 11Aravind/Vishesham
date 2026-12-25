import Link from 'next/link';
import { rupees, type Template } from '@/lib/types';
import { LiveThumb } from './LiveThumb';

type Card = Pick<Template, 'slug' | 'name' | 'tagline' | 'cover_url' | 'price_paise' | 'mrp_paise'>;
export const Cost = ({ t }: { t: Pick<Template, 'price_paise' | 'mrp_paise'> }) => <>{t.mrp_paise && <s>{rupees(t.mrp_paise)}</s>}{rupees(t.price_paise)}</>;
/** The cover picture, or the design itself when no cover was added. */
/* eslint-disable-next-line @next/next/no-img-element */
export const Cover = ({ t }: { t: Pick<Template, 'cover_url' | 'name' | 'slug'> }) => t.cover_url ? <img src={t.cover_url} alt="" loading="lazy" /> : <LiveThumb slug={t.slug} />;
export const DesignCard = ({ t }: { t: Card }) => <Link className="item" href={`/templates/${t.slug}`}>
  <div className="pic"><Cover t={t} /><span className="play">Preview</span></div><b>{t.name}</b><span className="cost"><Cost t={t} /></span><span className="tagline">{t.tagline}</span></Link>;
export const Shelf = ({ list }: { list: Card[] }) => <div className={`shelf ${list.length > 3 ? 'many' : ''}`}>{list.map(t => <DesignCard key={t.slug} t={t} />)}</div>;
