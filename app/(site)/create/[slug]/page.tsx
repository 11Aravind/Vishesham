import { notFound } from 'next/navigation';
import { one } from '@/lib/db';
import { LINK } from '@/lib/env';
import { Maker } from '@/components/Maker';

export const metadata = { title: 'Your details' };
export default async function Create({ params }: { params: Promise<{ slug: string }> }) {
  const t = await one('templates', { slug: (await params).slug, active: true });
  if (!t) notFound();
  const { slug, name, ceremony_label, has_henna, has_verse, price_paise } = t;
  return <main className="wrap page"><Maker t={{ slug, name, ceremony_label, has_henna, has_verse, price_paise }} link={LINK} /></main>;
}
