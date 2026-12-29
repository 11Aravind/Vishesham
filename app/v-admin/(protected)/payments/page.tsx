import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { rupees, showDate } from '@/lib/types';
export default async function Pays() {
  await requireAdmin(); const list = await db.select('payments', {}, { order: 'created_at', desc: true });
  const paid = list.filter(p => p.status === 'paid'), twice = new Set(paid.filter(p => p.invitation_id && paid.some(x => x !== p && x.invitation_id === p.invitation_id)).map(p => p.id)), name = { created: 'Not finished', paid: 'Paid', refunded: 'Refunded' };
  return <><h1>Payments</h1><p className="soft" style={{ margin: '10px 0 20px' }}>To refund, open the payment in your PhonePe Business dashboard. A full refund made in one go marks it here and takes the site offline.</p>
    {twice.size > 0 && <p className="note err" style={{ marginBottom: 20 }}>Some customers paid twice. Refund one of each pair marked below.</p>}
    {list.length ? <div className="scroll"><table><thead><tr><th>Date</th><th>Customer</th><th>Site</th><th>Design</th><th className="n">Amount</th><th>Status</th><th>Payment ID</th></tr></thead><tbody>{list.slice(0, 500).map(p => <tr key={p.id}><td>{showDate(p.paid_at ?? p.created_at)}</td><td>{p.user_email}</td><td>{p.subdomain}</td><td>{p.template_name}</td><td className="n">{rupees(p.amount_paise)}</td><td><span className={`tag ${p.status}`}>{name[p.status]}</span>{twice.has(p.id) && <span className="err small"> paid twice</span>}</td><td className="small">{p.payment_id ?? p.order_id}</td></tr>)}</tbody></table></div> : <p className="soft">No payments yet.</p>}</>;
}
