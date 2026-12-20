'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { create, update, byIds } from '@/lib/airtable';
import { getActiveSeason, getViewer, priceFor, programFor, GRADES } from '@/lib/data';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();

export async function submitApplication(_: unknown, fd: FormData): Promise<{ error?: string }> {
  const v = await getViewer();
  if (!v) return { error: 'Please log in again.' };
  const season = await getActiveSeason();
  if (!season) return { error: 'Registration is not open yet.' };
  if (season.fields['Registration Open'] === false) return { error: 'Registration is closed.' };

  if (!fd.get('agree') || !fd.get('trips') || !fd.get('rules')) return { error: 'Please check all three agreements.' };

  // 1. Family (permanent)
  const famFields = {
    'Family Name': s(fd, 'familyName'),
    'Login Email': v.email,
    'Mother Name': s(fd, 'motherName'), 'Mother Phone': s(fd, 'motherPhone'), 'Mother Email': s(fd, 'motherEmail') || v.email,
    'Father Name': s(fd, 'fatherName'), 'Father Phone': s(fd, 'fatherPhone'),
    Address: s(fd, 'address'), 'Home Phone': s(fd, 'homePhone'),
  };
  if (!famFields['Family Name'] || !famFields['Mother Phone']) return { error: 'Please fill in the family name and mother’s phone.' };
  const family = v.family ? await update('Families', v.family.id, famFields) : await create('Families', famFields);

  // 2. Daughters
  const count = Number(fd.get('count') || 0);
  const existing = new Set<string>((family.fields.Campers as string[]) || []);
  const seasonRegs = (await byIds('Registrations', (family.fields.Registrations as string[]) || [])).filter((r) => (r.fields.Season || []).includes(season.id));
  const alreadyIn = new Set(seasonRegs.flatMap((r) => r.fields.Camper || []));
  let made = 0;

  for (let i = 0; i < count; i++) {
    const p = (k: string) => s(fd, `d${i}_${k}`);
    if (p('include') !== 'on') continue;
    const grade = p('grade');
    if (!GRADES.includes(grade as any)) return { error: `Please choose a grade for ${p('first') || 'each daughter'}.` };
    const camperFields: Record<string, any> = {
      'First Name': p('first'), 'Last Name': p('last') || famFields['Family Name'],
      'Camper Name': `${p('first')} ${p('last') || famFields['Family Name']}`.trim(),
      School: p('school') || undefined, 'Camper Cell': p('cell'),
      'Allergies / Medical Info': p('medical'), 'Kupat Cholim': p('kupah') || undefined, 'Doctor Name and Number': p('doctor'),
      'T.Z. Number': p('tz'), 'Emergency Contact Name and Relationship': p('emName'), 'Emergency Contact Phone': p('emPhone'),
      'T-shirt Size': p('tshirt') || undefined, 'Sweatshirt Size': p('sweat') || undefined,
      'Favorite Activities': p('favAct'), 'Special Talents': p('talents'), 'Favorite Food': p('food'), 'Favorite Color': p('color'), 'Favorite Song/Singer': p('song'),
      'How Did You Hear About Us': p('heard'),
    };
    Object.keys(camperFields).forEach((k) => (camperFields[k] === '' || camperFields[k] === undefined) && delete camperFields[k]);
    if (!camperFields['First Name']) return { error: 'Each daughter needs a first name.' };

    const id = p('id');
    let camperId = id && existing.has(id) ? id : '';
    if (camperId) await update('Campers', camperId, camperFields);
    else camperId = (await create('Campers', { ...camperFields, Family: [family.id] })).id;

    if (alreadyIn.has(camperId)) continue; // already registered this season
    await create('Registrations', {
      Registration: `${camperFields['Camper Name']} · ${season.fields.Year ?? ''}`.trim(),
      Camper: [camperId], Family: [family.id], Season: [season.id],
      Grade: grade, Program: programFor(grade), Price: priceFor(season.fields, grade),
      Status: 'Application submitted', 'New or Returning': id ? 'Returning' : 'New',
      'Agreed to Camp Details': true, 'Trip/Overnight Permission': true, 'BY Rules': true,
      'Submitted At': new Date().toISOString(),
    });
    made++;
  }
  if (!made && !alreadyIn.size) return { error: 'Please add at least one daughter.' };
  revalidatePath('/family');
  redirect('/family?submitted=1');
}
