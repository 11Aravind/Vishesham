import type { ReactNode } from 'react';
import { requireAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/db';
import { AdminNav } from '@/components/AdminNav';
export const metadata = { title: 'Admin', robots: { index: false } };
export default async function Admin({ children }: { children: ReactNode }) { await requireAdmin(); const s = await getSettings(); return <div className="admin"><AdminNav brand={s.brand_name} /><main>{children}</main></div>; }
