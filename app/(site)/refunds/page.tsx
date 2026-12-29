import Link from 'next/link';
import { getSettings } from '@/lib/cached';
export const metadata = { title: 'Refunds and cancellation' };
export default async function Page() {
  const s = await getSettings();
  return <main className="wrap page prose"><h1>Refunds and cancellation</h1>
    <p>You can preview the whole design with your own details before you pay.</p>
    <h2>You get a full refund if</h2><p>you paid but your site did not open within 24 hours, you were charged twice, or a fault on our side keeps your site offline and we cannot fix it before the wedding.</p>
    <h2>We do not refund</h2><p>a site that has opened and works, because it is made and delivered at once. You can still edit it, or move the date if the wedding is postponed.</p>
    <h2>How to ask</h2><p>Write to {s.brand_name} from the <Link href="/contact">contact page</Link> with your site address. Approved refunds go back to the way you paid, usually within 5 to 7 working days.</p>
    <h2>Delivery</h2><p>Nothing is posted to you. Your website opens online after payment.</p></main>;
}
