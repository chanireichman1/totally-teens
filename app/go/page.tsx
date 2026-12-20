import { redirect } from 'next/navigation';
import { getViewer } from '@/lib/data';

// After login, send each person to the right place.
export default async function Go() {
  const v = await getViewer();
  if (!v) redirect('/sign-in');
  if (v.isDirector) redirect('/admin');
  if (v.staff && (v.isActiveStaff || v.application)) redirect('/staff');
  if (v.family) redirect('/family');
  redirect('/register');
}
