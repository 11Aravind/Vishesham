import { getSettings } from '@/lib/cached';
export const metadata = { title: 'Contact' };
export default async function Page() {
  const s = await getSettings(), any = s.support_email || s.support_phone;
  return <main className="wrap page prose"><h1>Contact</h1>{!any && <p className="soft">Contact details are coming soon.</p>}
    {s.support_phone && <p>Phone or WhatsApp: <a href={`tel:${s.support_phone.replace(/[^+\d]/g, '')}`}>{s.support_phone}</a></p>}{s.support_email && <p>Email: <a href={`mailto:${s.support_email}`}>{s.support_email}</a></p>}
    {(s.business_name || s.business_address) && <p style={{ whiteSpace: 'pre-line' }}>{s.business_name}{'\n'}{s.business_address}</p>}</main>;
}
