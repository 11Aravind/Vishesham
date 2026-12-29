import Link from 'next/link';
import { getSettings } from '@/lib/cached';
export const metadata = { title: 'Terms' };
export default async function Page() {
  const s = await getSettings(), who = s.business_name || s.brand_name;
  return <main className="wrap page prose"><h1>Terms</h1><p>These terms are between you and {who}, which runs {s.brand_name}.</p>
    <h2>What you buy</h2><p>One payment gives you one invitation website, using the design you picked, at the address you chose. It opens after payment and stays up for the number of days shown at checkout. It then closes by itself.</p>
    <h2>Your content</h2><p>The names, places and text you enter are yours. You confirm you may share them. You may not use an invitation to pretend to be someone else, to collect money or passwords, or for anything illegal or hateful. We may take such a site offline.</p>
    <h2>The design</h2><p>The designs belong to {who}. You may share your link freely. You may not copy or resell the design.</p>
    <h2>Changes</h2><p>While your site is live you can edit your details and move the date by up to 180 days. The address cannot change after you go live.</p>
    <h2>If something breaks</h2><p>Tell us through the <Link href="/contact">contact page</Link> and we will fix it. The <Link href="/refunds">refund policy</Link> says when you get your money back.</p></main>;
}
