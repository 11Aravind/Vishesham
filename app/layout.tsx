import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import '@fontsource-variable/anek-malayalam';
import './globals.css';
import { getSettings } from '@/lib/cached';
import { siteUrl } from '@/lib/env';

export const dynamic = 'force-dynamic';
export const viewport: Viewport = { width: 'device-width', initialScale: 1, themeColor: '#9f1239' };
export async function generateMetadata(): Promise<Metadata> {
  const { brand_name } = await getSettings();
  return { metadataBase: new URL(siteUrl), title: { default: `${brand_name}: animated wedding invitation websites`, template: `%s | ${brand_name}` }, description: 'Malayalam wedding invitation websites your guests scroll through on their phone. Pick a design, fill in your details, pay once.', openGraph: { images: ['/covers/ambalam-share.jpg'] } };
}
export default function Root({ children }: { children: ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
