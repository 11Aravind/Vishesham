import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/auth';
import { one } from '@/lib/db';
import { bridgeSource } from '@/lib/render';
import { deleteTemplate } from '@/app/v-admin/actions';
import { TemplateForm } from '@/components/AdminForms';
export default async function Edit({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ made?: string; used?: string }> }) {
  await requireAdmin(); const { id } = await params, q = await searchParams, bridge = await bridgeSource();
  if (id === 'new') return <><h1 style={{ marginBottom: 24 }}>Add template</h1><TemplateForm bridge={bridge} /></>;
  const t = await one('templates', { id }).catch(() => undefined); if (!t) notFound();
  const { html, ...rest } = t;
  return <><h1 style={{ marginBottom: 24 }}>{t.name}</h1>{q.made && <p className="note ok" style={{ marginBottom: 24 }}>{t.active ? 'Added. It is on sale now.' : 'Added. Turn on "On sale" when it looks right.'}</p>}{q.used && <p className="note err" style={{ marginBottom: 24 }}>Customers have invitations with this template, so it cannot be deleted. Turn off &quot;On sale&quot; instead.</p>}
    <TemplateForm key={t.id} t={{ ...rest, custom: Boolean(html) }} stamp={Date.now()} bridge={bridge} /><form action={deleteTemplate} style={{ marginTop: 20 }}><input type="hidden" name="id" value={t.id} /><button className="link">Delete this template</button></form></>;
}
