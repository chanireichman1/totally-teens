'use server';
import { revalidatePath } from 'next/cache';
import { create, update } from '@/lib/airtable';
import { getActiveSeason, getViewer } from '@/lib/data';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

export async function applyStaff(_: unknown, fd: FormData): Promise<{ error?: string; ok?: boolean }> {
  const v = await getViewer();
  if (!v) return { error: 'Please log in again.' };
  const season = await getActiveSeason();
  if (!season) return { error: 'Applications are not open yet.' };
  if (v.application) return { ok: true };
  const name = s(fd, 'name');
  if (!name || !s(fd, 'phone')) return { error: 'Please fill in your name and phone.' };

  const staffFields = { 'Full Name': name, 'Login Email': v.email, Phone: s(fd, 'phone'), 'Birth Date': s(fd, 'birth') || undefined, 'Good At': fd.getAll('goodAt').map(String), 'T-shirt Size': s(fd, 'tshirt') || undefined, 'Sweatshirt Size': s(fd, 'sweat') || undefined };
  Object.keys(staffFields).forEach((k) => (staffFields as any)[k] === undefined && delete (staffFields as any)[k]);
  const staff = v.staff ? await update('Staff', v.staff.id, staffFields) : await create('Staff', staffFields);

  await create('Staff Applications', {
    Application: `${name} · ${season.fields.Year ?? ''}`.trim(),
    'Staff Member': [staff.id], Season: [season.id],
    Position: s(fd, 'position') || 'Counselor', Status: 'Submitted',
    Experience: s(fd, 'experience'), 'Why Totally Teens': s(fd, 'why'),
    'Reference 1 Name and Phone': s(fd, 'ref1'), 'Reference 2 Name and Phone': s(fd, 'ref2'),
    'Available All Dates': s(fd, 'available') || undefined, 'Dates Away': s(fd, 'away'),
    'Submitted At': new Date().toISOString(),
  });
  revalidatePath('/staff');
  return { ok: true };
}

export async function postBunkUpdate(_: unknown, fd: FormData): Promise<{ error?: string; ok?: boolean }> {
  const v = await getViewer();
  if (!v?.isActiveStaff || !v.staff) return { error: 'Not allowed.' };
  const season = await getActiveSeason();
  const bunkId = s(fd, 'bunk');
  const allowed = v.isDirector || (v.application?.fields['Assigned Bunk'] || []).includes(bunkId) || (v.staff.fields.Bunks || []).includes(bunkId);
  if (!season || !allowed) return { error: 'Not allowed for this bunk.' };
  if (!s(fd, 'title')) return { error: 'Add a title.' };
  await create('Announcements', { Title: s(fd, 'title'), Message: s(fd, 'message'), Bunks: [bunkId], Season: [season.id], Status: 'Posted', 'Post At': new Date().toISOString(), 'Posted By': v.staff.fields['Full Name'] });
  revalidatePath(`/bunk/${bunkId}`);
  return { ok: true };
}
