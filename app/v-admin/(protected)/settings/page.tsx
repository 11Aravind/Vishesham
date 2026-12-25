import { requireAdmin } from '@/lib/auth';
import { getSettings } from '@/lib/db';
import { SettingsForm } from '@/components/AdminForms';
export default async function Page() { await requireAdmin(); return <><h1>Settings</h1><SettingsForm s={await getSettings()} /></>; }
