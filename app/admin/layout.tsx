import { redirect } from 'next/navigation';
import AdminNav from '@/components/AdminNav';
import { getViewer, byIds } from '@/lib/data';
import { seasonRegistrations, seasonStaff } from '@/lib/admin';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const v = await getViewer();
  if (!v) redirect('/sign-in');
  if (!v.isDirector) redirect('/go');
  const [regs, staff] = await Promise.all([seasonRegistrations(), seasonStaff()]);
  const tasks = regs ? await byIds('Tasks', regs.season.fields.Tasks || []).catch(() => []) : [];
  const counts = {
    apps: regs?.active.length || 0,
    pending: regs?.active.filter((r) => !r.reg.fields['Deposit Paid']).length || 0,
    campers: regs?.active.filter((r) => r.reg.fields.Status === 'In').length || 0,
    staff: staff?.accepted.length || 0,
    review: staff?.toReview.length || 0,
    tasks: tasks.filter((t) => t.fields.Status !== 'Done').length,
  };
  return (
    <div className="admin">
      <AdminNav season={regs?.season.fields.Season || 'No active season'} counts={counts} />
      <main className="admin-main">{children}</main>
    </div>
  );
}
