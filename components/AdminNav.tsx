'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from '@/app/actions';
const LINKS = [['/v-admin', 'Overview'], ['/v-admin/templates', 'Templates'], ['/v-admin/invitations', 'Invitations'], ['/v-admin/payments', 'Payments'], ['/v-admin/settings', 'Settings']];
export function AdminNav({ brand }: { brand: string }) {
  const path = usePathname();
  return <nav aria-label="Admin"><Link className="brand" href="/">{brand}</Link>{LINKS.map(([h, l]) => <Link key={h} href={h} aria-current={(h === '/v-admin' ? path === h : path.startsWith(h)) ? 'page' : undefined}>{l}</Link>)}<form action={signOut}><button className="link">Log out</button></form></nav>;
}
