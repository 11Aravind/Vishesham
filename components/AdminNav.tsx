'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
const LINKS = [['/admin', 'Overview'], ['/admin/templates', 'Templates'], ['/admin/invitations', 'Invitations'], ['/admin/payments', 'Payments'], ['/admin/settings', 'Settings']];
export function AdminNav({ brand }: { brand: string }) {
  const path = usePathname();
  return <nav aria-label="Admin"><Link className="brand" href="/">{brand}</Link>{LINKS.map(([h, l]) => <Link key={h} href={h} aria-current={(h === '/admin' ? path === h : path.startsWith(h)) ? 'page' : undefined}>{l}</Link>)}</nav>;
}
