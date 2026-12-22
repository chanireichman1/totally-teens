'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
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
  if (type === 'Deposit') {
    const fields: Record<string, any> = { 'Deposit Paid': true, Status: 'In' };
    // One bunk for her grade? Put her in it automatically.
    if (!(reg.fields.Bunk || []).length && season) {
      const match = (await byIds('Bunks', season.fields.Bunks || [])).filter((b) => b.fields.Grade === reg.fields.Grade);
      if (match.length === 1) fields.Bunk = [match[0].id];
    }
    await update('Registrations', regId, fields);
  }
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
  const date = s(fd, 'date');
  const fields = {
    Activity: s(fd, 'activity'), Date: date || null, Start: s(fd, 'start'), End: s(fd, 'end'), Type: s(fd, 'type') || 'Regular day',
    Who: fd.getAll('who').map(String), 'Notes for Parents': s(fd, 'parents'), 'Staff Notes': s(fd, 'staffNotes'),
    'Planning Status': s(fd, 'planning') || (date ? 'Confirmed' : 'Idea'), 'Post Reminder Day Before': fd.get('reminder') === 'on', Season: [season.id],
    Cost: s(fd, 'cost') ? Number(s(fd, 'cost')) : null, 'Cost Basis': s(fd, 'basis') || 'Total',
  };
  if (!fields.Activity) throw new Error('Activity name is required');
  const id = s(fd, 'id');
  if (isId(id)) await update('Schedule', id, fields); else await create('Schedule', fields);
  refresh();
  const back = s(fd, 'back');
  if (back.startsWith('/admin/schedule')) redirect(back.includes('view=calendar') || !date ? back : `/admin/schedule?day=${date}`);
}

/** Day plan: add an activity straight onto a day. */
export async function quickActivity(fd: FormData) {
  await director();
  const season = await getActiveSeason();
  const date = s(fd, 'date');
  if (!season || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !s(fd, 'activity')) throw new Error('Title and day are required');
  await create('Schedule', { Activity: s(fd, 'activity'), Date: date, Start: s(fd, 'start'), End: s(fd, 'end'), Type: s(fd, 'type') || 'Regular day', 'Planning Status': 'Confirmed', Season: [season.id] });
  refresh();
}

/** Day plan: put an idea on a day. */
export async function scheduleIdea(fd: FormData) {
  await director();
  const id = s(fd, 'id'), date = s(fd, 'date');
  if (!isId(id) || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Bad input');
  await update('Schedule', id, { Date: date, 'Planning Status': 'Maybe' });
  refresh();
}

/** Drag-and-drop: move an activity to another day (or back to the ideas list with no date). */
export async function moveActivity(id: string, date: string | null) {
  await director();
  if (!isId(id)) throw new Error('Bad activity');
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Bad date');
  await update('Schedule', id, date ? { Date: date } : { Date: null, 'Planning Status': 'Idea' });
  refresh();
}

/** Copy an activity to another day. */
export async function duplicateActivity(fd: FormData) {
  await director();
  const id = s(fd, 'id');
  if (!isId(id)) return;
  const a = await get('Schedule', id);
  const f = a.fields;
  await create('Schedule', { Activity: `${f.Activity} (copy)`, Date: null, Start: f.Start, End: f.End, Type: f.Type, Who: f.Who, 'Notes for Parents': f['Notes for Parents'], 'Staff Notes': f['Staff Notes'], 'Planning Status': 'Idea', Cost: f.Cost, 'Cost Basis': f['Cost Basis'], Season: f.Season });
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
  const to = fd.getAll('to').map(String);
  if (!to.length) throw new Error('Choose who it goes to');
  const audience = [...(to.includes('parents') ? ['All parents'] : []), ...(to.includes('staff') ? ['Staff'] : [])];
  const when = s(fd, 'postAt');
  const later = when && Date.parse(when) > Date.now();
  await create('Announcements', {
    Title: s(fd, 'title'), Message: s(fd, 'message'), Audience: audience,
    Bunks: to.filter(isId), Season: [season.id], Pinned: fd.get('pinned') === 'on',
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
  if (fd.has('bunk')) fields['Assigned Bunk'] = isId(s(fd, 'bunk')) ? [s(fd, 'bunk')] : [];
  const app = await update('Staff Applications', id, fields);
  await syncCounselor(app.fields);
  refresh();
}

/** Parents see a counselor on a bunk only once she is Accepted, and only on her assigned bunk. */
async function syncCounselor(app: Record<string, any>) {
  const staffId = (app['Staff Member'] || [])[0];
  const season = await getActiveSeason();
  if (!staffId || !season) return;
  const want = app.Status === 'Accepted' ? (app['Assigned Bunk'] || [])[0] : undefined;
  for (const b of await byIds('Bunks', season.fields.Bunks || [])) {
    const has = (b.fields.Counselors || []).includes(staffId);
    if (b.id === want && !has) await update('Bunks', b.id, { Counselors: [...(b.fields.Counselors || []), staffId] });
    if (b.id !== want && has) await update('Bunks', b.id, { Counselors: (b.fields.Counselors || []).filter((x: string) => x !== staffId) });
  }
}

export async function updateStaffProfile(fd: FormData) {
  await director();
  const id = s(fd, 'staff');
  if (!isId(id)) return;
  const fields: Record<string, any> = {};
  const map: [string, string][] = [['name', 'Full Name'], ['phone', 'Phone'], ['bio', 'Bio for Parents'], ['school', 'School / Seminary'], ['notes', 'Director Notes'], ['tshirt', 'T-shirt Size'], ['sweat', 'Sweatshirt Size'], ['email', 'Login Email']];
  for (const [k, f] of map) if (fd.has(k)) fields[f] = s(fd, k) || null;
  if (fd.has('birth')) fields['Birth Date'] = s(fd, 'birth') || null;
  if (fd.has('goodat')) fields['Good At'] = fd.getAll('goodat').map(String).filter(Boolean);
  if (fields['Full Name'] === null) delete fields['Full Name'];
  await update('Staff', id, fields);
  refresh();
}

export async function setStaffPhoto(staffId: string, publicId: string) {
  await director();
  if (!isId(staffId) || !/^totally-teens\/staff\/[\w\-\/]+$/.test(publicId)) throw new Error('Bad photo');
  await update('Staff', staffId, { 'Photo ID': publicId });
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
  if (fd.has('basis')) fields['Cost Basis'] = s(fd, 'basis') || 'Total';
  if (fd.has('schedule')) fields.Schedule = isId(s(fd, 'schedule')) ? [s(fd, 'schedule')] : [];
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
  if (fd.has('schedule')) fields.Schedule = isId(s(fd, 'schedule')) ? [s(fd, 'schedule')] : [];
  if (isId(id)) await update('Tasks', id, fields);
  else {
    if (!fields.Task) throw new Error('Task required');
    await create('Tasks', { Status: 'To do', ...fields, Season: [season.id] });
  }
  refresh();
}

/* ---------- Budget ---------- */
export async function saveExpense(fd: FormData) {
  await director();
  const season = await getActiveSeason();
  if (!season) throw new Error('No active season');
  const id = s(fd, 'id');
  const fields: Record<string, any> = {};
  if (fd.has('expense')) fields.Expense = s(fd, 'expense');
  if (fd.has('category')) fields.Category = s(fd, 'category') || 'Other';
  if (fd.has('amount')) fields.Amount = s(fd, 'amount') ? Number(s(fd, 'amount')) : null;
  if (fd.has('basis')) fields['Cost Basis'] = s(fd, 'basis') || 'Total';
  if (fd.has('date')) fields.Date = s(fd, 'date') || null;
  if (fd.has('vendor')) fields.Vendor = s(fd, 'vendor');
  if (fd.has('notes')) fields.Notes = s(fd, 'notes');
  if (fd.has('paid')) fields.Paid = s(fd, 'paid') === '1' || s(fd, 'paid') === 'on';
  if (fd.has('schedule')) fields.Schedule = isId(s(fd, 'schedule')) ? [s(fd, 'schedule')] : [];
  if (isId(id)) await update('Expenses', id, fields);
  else {
    if (!fields.Expense) throw new Error('Expense name required');
    const target = isId(s(fd, 'season')) ? s(fd, 'season') : season.id; // a past season can be chosen on the Year over year page
    await create('Expenses', { 'Cost Basis': 'Total', ...fields, Season: [target] });
  }
  refresh();
}

/* ---------- Remove (archive) ---------- */
// Nothing is ever deleted: "Remove" ticks Archived, which hides it everywhere. Untick in Airtable (or Undo) to restore.
const REMOVABLE = ['Schedule', 'Tasks', 'To Order', 'Expenses', 'Albums', 'Photos'];
export async function setArchived(table: string, id: string, archived: boolean) {
  await director();
  if (!REMOVABLE.includes(table) || !isId(id)) throw new Error('Cannot remove that');
  await update(table, id, { Archived: archived });
  refresh();
}

/** Set the cost of an activity (also for past seasons, from the Year over year page). */
export async function setActivityCost(fd: FormData) {
  await director();
  const id = s(fd, 'id');
  if (!isId(id)) return;
  await update('Schedule', id, { Cost: s(fd, 'cost') ? Number(s(fd, 'cost')) : null, 'Cost Basis': s(fd, 'basis') || 'Total' });
  refresh();
}
