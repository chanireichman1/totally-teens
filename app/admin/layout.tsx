import { redirect } from 'next/navigation';
import AdminNav from '@/components/AdminNav';
import { getActiveSeason, getViewer } from '@/lib/data';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v) redirect('/sign-in');
  if (!v.isDirector) redirect('/go');
  const season = await getActiveSeason();
  return (
    <div className="admin">
      <AdminNav season={season?.fields.Season || 'No active season'} />
      <main className="admin-main">{children}</main>
    </div>
  );
}
