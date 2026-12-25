'use client';
import { useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

const sb = () => createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!);
export function Login({ next, google }: { next: string; google: boolean }) {
  const [mode, setMode] = useState<'in' | 'up' | 'forgot'>('in'), [msg, setMsg] = useState(''), [good, setGood] = useState(false), [busy, setBusy] = useState(false);
  const back = (to: string) => `${location.origin}/auth/callback?next=${encodeURIComponent(to)}`;
  async function submit(f: FormData) {
    setBusy(true); setMsg(''); setGood(false);
    const email = String(f.get('email')).trim(), password = String(f.get('password') ?? ''), a = sb().auth;
    if (mode === 'forgot') { const { error } = await a.resetPasswordForEmail(email, { redirectTo: back('/password') }); setGood(!error); setMsg(error?.message ?? 'If that email has an account, a link is on its way.'); }
    else if (mode === 'up') { const { data, error } = await a.signUp({ email, password, options: { emailRedirectTo: back(next) } }); if (data.session) return location.assign(next); setGood(!error); setMsg(error?.message ?? 'Check your email and open the link to finish.'); }
    else { const { error } = await a.signInWithPassword({ email, password }); if (!error) return location.assign(next); setMsg(error.message); }
    setBusy(false);
  }
  return <div className="box"><h1 style={{ fontSize: 40 }}>{mode === 'up' ? 'Create an account' : mode === 'forgot' ? 'Reset password' : 'Log in'}</h1>
    {google && mode !== 'forgot' && <button className="btn line" onClick={() => sb().auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back(next) } })}>Continue with Google</button>}
    <form onSubmit={e => { e.preventDefault(); submit(new FormData(e.currentTarget)); }} style={{ display: 'grid', gap: 16 }}>
      <div><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required /></div>
      {mode !== 'forgot' && <div><label htmlFor="password">Password</label><input id="password" name="password" type="password" minLength={8} autoComplete={mode === 'up' ? 'new-password' : 'current-password'} required />{mode === 'up' && <p className="hint">At least 8 characters.</p>}</div>}
      <button className="btn" disabled={busy}>{mode === 'up' ? 'Create account' : mode === 'forgot' ? 'Send the link' : 'Log in'}</button><p className={good ? 'ok' : 'err'} aria-live="polite">{msg}</p>
    </form>
    <div className="acts">{mode !== 'in' && <button className="link" onClick={() => setMode('in')}>I have an account</button>}{mode !== 'up' && <button className="link" onClick={() => setMode('up')}>Create an account</button>}{mode === 'in' && <button className="link" onClick={() => setMode('forgot')}>Forgot password</button>}</div></div>;
}
export function NewPassword() {
  const [msg, setMsg] = useState('');
  return <form className="box" action={async f => { const { error } = await sb().auth.updateUser({ password: String(f.get('password')) }); if (error) setMsg(error.message); else location.assign('/dashboard'); }}>
    <h1 style={{ fontSize: 40 }}>Choose a new password</h1><div><label htmlFor="password">New password</label><input id="password" name="password" type="password" minLength={8} autoComplete="new-password" required /></div><button className="btn">Save password</button><p className="err" aria-live="polite">{msg}</p></form>;
}
