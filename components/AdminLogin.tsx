'use client';
import { useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

const sb = () => createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
/** Admin only: no sign-up here, so a stranger cannot even create an account to try passwords against. */
export function AdminLogin({ next }: { next: string }) {
  const [forgot, setForgot] = useState(false), [msg, setMsg] = useState(''), [good, setGood] = useState(false), [busy, setBusy] = useState(false);
  async function submit(f: FormData) {
    setBusy(true); setMsg(''); setGood(false);
    const email = String(f.get('email')).trim(), password = String(f.get('password') ?? ''), a = sb().auth;
    if (forgot) { const { error } = await a.resetPasswordForEmail(email, { redirectTo: `${location.origin}/auth/callback?next=${encodeURIComponent('/password')}` }); setGood(!error); setMsg(error?.message ?? 'If that email can sign in here, a link is on its way.'); }
    else { const { error } = await a.signInWithPassword({ email, password }); if (!error) return location.assign(next); setMsg('Wrong email or password.'); }
    setBusy(false);
  }
  return <div className="box"><h1 style={{ fontSize: 40 }}>Admin sign in</h1>
    <form onSubmit={e => { e.preventDefault(); submit(new FormData(e.currentTarget)); }} style={{ display: 'grid', gap: 16 }}>
      <div><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
      {!forgot && <div><label htmlFor="password">Password</label><input id="password" name="password" type="password" minLength={8} autoComplete="current-password" required /></div>}
      <button className="btn" disabled={busy}>{forgot ? 'Send the link' : 'Log in'}</button><p className={good ? 'ok' : 'err'} aria-live="polite">{msg}</p>
    </form>
    <div className="acts"><button className="link" onClick={() => { setForgot(!forgot); setMsg(''); }}>{forgot ? 'Back to sign in' : 'Forgot password'}</button></div></div>;
}
