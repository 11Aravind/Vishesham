import { requireUser } from '@/lib/auth';
import { NewPassword } from '@/components/Login';
export default async function Page() { await requireUser('/password'); return <main className="wrap page"><NewPassword /></main>; }
