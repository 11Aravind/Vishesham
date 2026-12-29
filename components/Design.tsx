import Link from 'next/link';
import { rupees, type Template } from '@/lib/types';
import { LiveThumb } from './LiveThumb';

type Card = Pick<Template, 'slug' | 'name' | 'tagline' | 'cover_url' | 'price_paise' | 'mrp_paise'>;
export const Cost = ({ t }: { t: Pick<Template, 'price_paise' | 'mrp_paise'> }) => <>{t.mrp_paise && <s>{rupees(t.mrp_paise)}</s>}{rupees(t.price_paise)}</>;
/** The cover picture, or the design itself when no cover was added. */
/* eslint-disable-next-line @next/next/no-img-element */
export const Cover = ({ t, first }: { t: Pick<Template, 'cover_url' | 'name' | 'slug'>; first?: boolean }) => t.cover_url ? <img src={t.cover_url} alt="" decoding="async" {...(first ? { fetchPriority: 'high' as const } : { loading: 'lazy' as const })} /> : <LiveThumb slug={t.slug} />;
export const DesignCard = ({ t, first }: { t: Card; first?: boolean }) => <Link className="item" prefetch href={`/templates/${t.slug}`}>
  <div className="pic"><Cover t={t} first={first} /><span className="play">Preview</span></div><b>{t.name}</b><span className="cost"><Cost t={t} /></span><span className="tagline">{t.tagline}</span></Link>;
/** `first` is for a shelf at the top of a page: its first row of covers loads right away. */
export const Shelf = ({ list, first }: { list: Card[]; first?: boolean }) => <div className={`shelf ${list.length > 3 ? 'many' : ''}`}>{list.map((t, i) => <DesignCard key={t.slug} t={t} first={first && i < 2} />)}</div>;
