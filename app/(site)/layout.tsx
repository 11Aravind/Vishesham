import Link from 'next/link';
import type { ReactNode } from 'react';
import { getSettings } from '@/lib/cached';
import { getUser } from '@/lib/auth';
import { isDemo } from '@/lib/env';
import { signOut } from '@/app/actions';

export default async function Site({ children }: { children: ReactNode }) {
  const [{ brand_name }, user] = await Promise.all([getSettings(), getUser()]);
  return <>
    {isDemo && <p className="demo">Demo mode. Payment is pretend.</p>}
    <header className="top"><div className="wrap">
      <Link className="brand" href="/">{brand_name}</Link>
      <nav className="main" aria-label="Main">
        {user ? <Link href="/dashboard">My invitations</Link> : <Link href="/login">Log in</Link>}
        {user?.admin && <Link href="/v-admin">Admin</Link>}
        {user && !isDemo && <form action={signOut}><button>Log out</button></form>}
      </nav>
    </div></header>
    {children}
    <footer className="end"><div className="wrap">
      <span className="brand">{brand_name}</span>
      <Link href="/contact">Contact</Link><Link href="/terms">Terms</Link><Link href="/refunds">Refunds</Link><Link href="/privacy">Privacy</Link>
    </div></footer>
  </>;
}
