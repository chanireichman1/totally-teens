'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { getViewer } from '@/lib/data';
import { update } from '@/lib/airtable';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

/** A parent updates her daughter's health, emergency and size details. Only her own daughters. */
export async function updateCamper(fd: FormData) {
  const v = await getViewer();
  if (!v?.family) throw new Error('Please log in');
  const id = s(fd, 'camper');
  if (!((v.family.fields.Campers as string[]) || []).includes(id)) throw new Error('Not your camper');
  await update('Campers', id, {
    'Allergies / Medical Info': s(fd, 'medical'), 'Kupat Cholim': s(fd, 'kupah') || null, 'Doctor Name and Number': s(fd, 'doctor'),
    'Emergency Contact Name and Relationship': s(fd, 'emName'), 'Emergency Contact Phone': s(fd, 'emPhone'),
    'T-shirt Size': s(fd, 'tshirt') || null, 'Sweatshirt Size': s(fd, 'sweat') || null,
  });
  revalidatePath('/family');
  redirect('/family?updated=1');
}

/** A parent updates the family's contact details. */
export async function updateFamily(fd: FormData) {
  const v = await getViewer();
  if (!v?.family) throw new Error('Please log in');
  await update('Families', v.family.id, {
    'Mother Name': s(fd, 'motherName'), 'Mother Phone': s(fd, 'motherPhone'),
    'Father Name': s(fd, 'fatherName'), 'Father Phone': s(fd, 'fatherPhone'),
    Address: s(fd, 'address'), 'Home Phone': s(fd, 'homePhone'),
  });
  revalidatePath('/family');
  redirect('/family?updated=1');
}
