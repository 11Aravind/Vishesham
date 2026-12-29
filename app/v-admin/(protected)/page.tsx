import Link from 'next/link';
import { requireAdmin } from '@/lib/auth';
import { db, getSettings } from '@/lib/db';
import { hasPhonePe, hasSupabase, PATH_LINKS, phonePeLive, ROOT_DOMAIN } from '@/lib/env';
import { rupees, showDate } from '@/lib/types';

export default async function Overview() {
  await requireAdmin();
  const [pays, invs, s] = await Promise.all([db.select('payments', {}, { order: 'created_at', desc: true }), db.select('invitations'), getSettings()]);
  const month = (d: string | null) => d && new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7);
  const now = month(new Date().toISOString()), paid = pays.filter(p => p.status === 'paid'), sum = (l: typeof pays) => rupees(l.reduce((n, p) => n + p.amount_paise, 0));
  const live = invs.filter(i => i.status === 'live'), soon = live.filter(i => i.expires_at && +new Date(i.expires_at) < Date.now() + 7 * 864e5);
  const todo = [[hasSupabase, 'Add the three Supabase keys'], [hasPhonePe, 'Add the PhonePe client ID and secret'], [!!(process.env.PHONEPE_WEBHOOK_USERNAME && process.env.PHONEPE_WEBHOOK_PASSWORD), 'Create the PhonePe webhook and add its username and password'], [phonePeLive, 'PhonePe is in test mode, so sites open without real money. Add the live keys and set PHONEPE_ENV to production'], [!!process.env.ADMIN_EMAILS, 'Add your email to ADMIN_EMAILS'], [!!process.env.CRON_SECRET, 'Add CRON_SECRET for the daily clean-up'], [!ROOT_DOMAIN.startsWith('localhost') && !PATH_LINKS, 'Add your own domain and set NEXT_PUBLIC_ROOT_DOMAIN'], [!!(s.support_email && s.business_name), 'Fill in contact details in Settings']].filter(x => !x[0]);
  return <><h1>Overview</h1>
    <div className="nums"><div><b>{sum(paid.filter(p => month(p.paid_at) === now))}</b>this month</div><div><b>{sum(paid)}</b>in total</div><div><b>{live.length}</b>sites live</div><div><b>{soon.length}</b>closing within 7 days</div><div><b>{invs.filter(i => i.status === 'draft').length}</b>unpaid drafts</div></div>
    {todo.length > 0 && <section className="note"><h2 style={{ margin: '0 0 8px' }}>Before you open to customers</h2><ul style={{ paddingLeft: 20 }}>{todo.map(x => <li key={String(x[1])}>{x[1]}</li>)}</ul></section>}
    <h2>Latest payments</h2>{paid.length ? <div className="scroll"><table><tbody>{paid.slice(0, 8).map(p => <tr key={p.id}><td>{p.subdomain}</td><td>{p.template_name}</td><td className="n">{rupees(p.amount_paise)}</td><td className="n">{showDate(p.paid_at)}</td></tr>)}</tbody></table></div> : <p className="soft">No payments yet.</p>}<p style={{ marginTop: 14 }}><Link href="/v-admin/payments">All payments</Link></p></>;
}
