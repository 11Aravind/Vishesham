import Link from 'next/link';
import { getSettings } from '@/lib/cached';
export const metadata = { title: 'Privacy' };
export default async function Page() {
  const s = await getSettings();
  return <main className="wrap page prose"><h1>Privacy</h1>
    <h2>What we keep</h2><p>Your email, the wedding details you type, a song if you upload one, the replies your guests send, and a record of your payment. Razorpay handles your card or UPI details. We never see them.</p>
    <h2>Who can see it</h2><p>Anyone with your link can see your invitation. We ask search engines not to list it. Only you and {s.brand_name} can see guest replies.</p>
    <h2>When we delete it</h2><p>Your wedding details, song and guest replies are deleted {s.grace_days} days after your site closes. Unpaid drafts are deleted after 30 days without changes. We keep payment records as long as tax law requires.</p>
    <h2>Services we use</h2><p>Supabase stores the data, Vercel runs the website, and Razorpay takes payments. Invitations load their lettering from Google Fonts. If you add a YouTube song, YouTube plays it and can see who opens your invitation.</p>
    <h2>Your choices</h2><p>Ask for a copy or for early deletion from the <Link href="/contact">contact page</Link>.</p></main>;
}
