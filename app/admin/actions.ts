'use server';
import { revalidatePath } from 'next/cache';
import { create, update, get, byIds, list } from '@/lib/airtable';
import { getActiveSeason, getViewer } from '@/lib/data';

const s = (fd: FormData, k: string) => String(fd.get(k) ?? '').trim();
const isId = (x: string) => /^rec[A-Za-z0-9]{14}$/.test(x);

async function director() {
  const v = await getViewer();
  if (!v?.isDirector) throw new Error('Director only');
  return v;
}
const refresh = () => revalidatePath('/', 'layout');

/* ---------- Registrations ---------- */
export async function recordPayment(fd: FormData) {
  await director();
  const regId = s(fd, 'reg');
  if (!isId(regId)) throw new Error('Bad registration');
  const reg = await get('Registrations', regId);
  const season = await getActiveSeason();
  const type = s(fd, 'type') || 'Deposit';
  const amount = Number(s(fd, 'amount')) || (type === 'Deposit' ? season?.fields['Deposit Per Girl'] || 0 : 0);
  await create('Payments', {
    Reference: `${reg.fields.Registration} · ${type}`, Date: new Date().toISOString().slice(0, 10), Amount: amount,
    Method: s(fd, 'method') || 'Cash', Type: type, Registration: [regId], Family: reg.fields.Family || [], Season: reg.fields.Season || [],
  });
  if (type === 'Deposit') await update('Registrations', regId, { 'Deposit Paid': true, Status: 'In' });
  refresh();
}

export async function setRegistration(fd: FormData) {
  await director();
  const regId = s(fd, 'reg');
  if (!isId(regId)) throw new Error('Bad registration');
  const fields: Record<string, any> = {};
  if (fd.has('bunk')) fields.Bunk = isId(s(fd, 'bunk')) ? [s(fd, 'bunk')] : [];
  if (fd.has('status')) fields.Status = s(fd, 'status');
  if (fd.has('notes')) fields['Admin Notes'] = s(fd, 'notes');
  await update('Registrations', regId, fields);
  refresh();
}

/* ---------- Schedule ---------- */
export async function saveActivity(fd: FormData) {
  await director();
  const season = await getActiveSeason();
  if (!season) throw new Error('No active season');
  const fields = {
    Activity: s(fd, 'activity'), Date: s(fd, 'date'), Start: s(fd, 'start'), End: s(fd, 'end'), Type: s(fd, 'type') || 'Regular day',
    Who: fd.getAll('who').map(String), 'Notes for Parents': s(fd, 'parents'), 'Staff Notes': s(fd, 'staffNotes'),
    'Planning Status': s(fd, 'planning') || 'Confirmed', 'Post Reminder Day Before': fd.get('reminder') === 'on', Season: [season.id],
  };
  if (!fields.Activity || !fields.Date) throw new Error('Activity and date are required');
  const id = s(fd, 'id');
  if (isId(id)) await update('Schedule', id, fields); else await create('Schedule', fields);
  refresh();
}

export async function copyScheduleFrom(fd: FormData) {
  await director();
  const season = await getActiveSeason();
  const from = s(fd, 'season');
  if (!season || !isId(from)) throw new Error('Choose a season');
  const old = await get('Seasons', from);
  const items = await byIds('Schedule', old.fields.Schedule || []);
  const shift = (d?: string) => (d ? `${(season.fields.Year || 0)}${d.slice(4)}` : undefined);
  for (const it of items) {
    const f = it.fields;
    await create('Schedule', { Activity: f.Activity, Date: shift(f.Date), Start: f.Start, End: f.End, Type: f.Type, Who: f.Who, 'Notes for Parents': f['Notes for Parents'], 'Staff Notes': f['Staff Notes'], 'Planning Status': 'Idea', Season: [season.id] });
  }
  refresh();
}

/* ---------- Announcements ---------- */
export async function postAnnouncement(fd: FormData) {
  const v = await director();
  const season = await getActiveSeason();
  if (!season) throw new Error('No active season');
  const when = s(fd, 'postAt');
  const later = when && Date.parse(when) > Date.now();
  await create('Announcements', {
    Title: s(fd, 'title'), Message: s(fd, 'message'), Audience: fd.getAll('audience').map(String),
    Bunks: fd.getAll('bunks').map(String).filter(isId), Season: [season.id], Pinned: fd.get('pinned') === 'on',
    Status: s(fd, 'draft') ? 'Draft' : later ? 'Scheduled' : 'Posted', 'Post At': later ? new Date(when).toISOString() : new Date().toISOString(),
    'Posted By': v.staff?.fields['Full Name'] || 'Director',
  });
  refresh();
}

export async function setAnnouncementStatus(fd: FormData) {
  await director();
  const id = s(fd, 'id');
  if (!isId(id)) return;
  await update('Announcements', id, { Status: s(fd, 'status') });
  refresh();
}

/* ---------- Photos ---------- */
export async function createAlbum(fd: FormData) {
  await director();
  const season = await getActiveSeason();
  if (!season || !s(fd, 'name')) throw new Error('Album name required');
  await create('Albums', { Album: s(fd, 'name'), Date: s(fd, 'date') || new Date().toISOString().slice(0, 10), Season: [season.id], Bunks: fd.getAll('bunks').map(String).filter(isId), 'Everyone Can See': fd.get('everyone') === 'on' });
  refresh();
}

/* ---------- Staff ---------- */
export async function staffDecision(fd: FormData) {
  await director();
  const id = s(fd, 'app');
  if (!isId(id)) throw new Error('Bad application');
  const fields: Record<string, any> = {};
  if (fd.has('status')) fields.Status = s(fd, 'status');
  if (fd.has('position')) fields.Position = s(fd, 'position');
  if (fd.has('bunk')) {
    const bunk = s(fd, 'bunk');
    fields['Assigned Bunk'] = isId(bunk) ? [bunk] : [];
    const app = await get('Staff Applications', id);
    const staffId = (app.fields['Staff Member'] || [])[0];
    if (staffId && isId(bunk)) {
      const b = await get('Bunks', bunk);
      const set = new Set<string>([...(b.fields.Counselors || []), staffId]);
      await update('Bunks', bunk, { Counselors: [...set] });
    }
  }
  await update('Staff Applications', id, fields);
  refresh();
}

export async function updateStaffProfile(fd: FormData) {
  await director();
  const id = s(fd, 'staff');
  if (!isId(id)) return;
  await update('Staff', id, { 'Bio for Parents': s(fd, 'bio'), 'Photo URL': s(fd, 'photo') || null, Phone: s(fd, 'phone') });
  refresh();
}

/* ---------- Seasons ---------- */
export async function createSeason(fd: FormData) {
  await director();
  const year = Number(s(fd, 'year'));
  if (!year) throw new Error('Year required');
  const prev = await getActiveSeason();
  const p: Record<string, any> = prev?.fields || {};
  const shift = (d?: string) => (d ? `${year}${d.slice(4)}` : undefined);
  const season = await create('Seasons', {
    Season: `Summer ${year}`, Year: year, Active: false, 'Registration Open': false, 'Summer Number': (p['Summer Number'] || 0) + (year - (p.Year || year)),
    'TT Price': p['TT Price'], 'Beyond Price': p['Beyond Price'], 'Deposit Per Girl': p['Deposit Per Girl'],
    'TT Start': shift(p['TT Start']), 'TT End': shift(p['TT End']), 'Beyond Start': shift(p['Beyond Start']), 'Beyond End': shift(p['Beyond End']),
    Hours: p.Hours, Location: p.Location, 'Bunk Capacity': p['Bunk Capacity'], 'Payment Link': p['Payment Link'], 'Video URL': p['Video URL'], 'Camp Details': p['Camp Details'],
  });
  if (prev && fd.get('copyBunks') === 'on') {
    for (const b of await byIds('Bunks', p.Bunks || [])) {
      await create('Bunks', { 'Bunk Name': b.fields['Bunk Name'], Grade: b.fields.Grade, Program: b.fields.Program, Tagline: b.fields.Tagline, Season: [season.id] });
    }
  }
  refresh();
}

export async function setActiveSeason(fd: FormData) {
  await director();
  const id = s(fd, 'season');
  if (!isId(id)) return;
  for (const r of await list('Seasons', { filterByFormula: '{Active}' })) if (r.id !== id) await update('Seasons', r.id, { Active: false });
  await update('Seasons', id, { Active: true });
  refresh();
}

export async function saveSeasonSettings(fd: FormData) {
  await director();
  const id = s(fd, 'season');
  if (!isId(id)) return;
  const num = (k: string) => (s(fd, k) ? Number(s(fd, k)) : null);
  await update('Seasons', id, {
    'Registration Open': fd.get('open') === 'on', 'TT Price': num('tt'), 'Beyond Price': num('beyond'), 'Deposit Per Girl': num('deposit'),
    'TT Start': s(fd, 'ttStart') || null, 'TT End': s(fd, 'ttEnd') || null, 'Beyond Start': s(fd, 'bStart') || null, 'Beyond End': s(fd, 'bEnd') || null,
    Hours: s(fd, 'hours'), Location: s(fd, 'location'), 'Payment Link': s(fd, 'payment') || null, 'Video URL': s(fd, 'video') || null, 'Camp Details': s(fd, 'details'),
  });
  refresh();
}

export async function addBunk(fd: FormData) {
  await director();
  const season = await getActiveSeason();
  if (!season || !s(fd, 'name')) return;
  const grade = s(fd, 'grade');
  await create('Bunks', { 'Bunk Name': s(fd, 'name'), Grade: grade, Program: grade.startsWith('8') ? 'Totally Teens Beyond' : 'Totally Teens', Season: [season.id] });
  refresh();
}

/* ---------- Families ---------- */
export async function saveFamilyNotes(fd: FormData) {
  await director();
  const id = s(fd, 'family');
  if (!isId(id)) return;
  await update('Families', id, { Notes: s(fd, 'notes') });
  refresh();
}

/* ---------- Shopping ---------- */
export async function saveItem(fd: FormData) {
  await director();
  const season = await getActiveSeason();
  if (!season) throw new Error('No active season');
  const id = s(fd, 'id');
  const fields: Record<string, any> = {};
  if (fd.has('item')) fields.Item = s(fd, 'item');
  if (fd.has('qty')) fields.Quantity = s(fd, 'qty') ? Number(s(fd, 'qty')) : null;
  if (fd.has('cost')) fields.Cost = s(fd, 'cost') ? Number(s(fd, 'cost')) : null;
  if (fd.has('notes')) fields.Notes = s(fd, 'notes');
  if (fd.has('status')) { fields.Status = s(fd, 'status'); fields.Done = s(fd, 'status') === 'Arrived'; }
  if (isId(id)) await update('To Order', id, fields);
  else {
    if (!fields.Item) throw new Error('Item name required');
    await create('To Order', { Status: 'To buy', ...fields, Season: [season.id] });
  }
  refresh();
}

/* ---------- Tasks ---------- */
export async function saveTask(fd: FormData) {
  await director();
  const season = await getActiveSeason();
  if (!season) throw new Error('No active season');
  const id = s(fd, 'id');
  const fields: Record<string, any> = {};
  if (fd.has('task')) fields.Task = s(fd, 'task');
  if (fd.has('due')) fields.Due = s(fd, 'due') || null;
  if (fd.has('owner')) fields.Owner = s(fd, 'owner');
  if (fd.has('notes')) fields.Notes = s(fd, 'notes');
  if (fd.has('status')) fields.Status = s(fd, 'status');
  if (isId(id)) await update('Tasks', id, fields);
  else {
    if (!fields.Task) throw new Error('Task required');
    await create('Tasks', { Status: 'To do', ...fields, Season: [season.id] });
  }
  refresh();
}
