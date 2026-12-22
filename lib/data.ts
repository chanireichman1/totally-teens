// Camp-specific data access. All functions run on the server only.
import 'server-only';
import { cache } from 'react';
import { currentUser } from '@clerk/nextjs/server';
import { list, byIds, get, q, type Rec } from './airtable';

export const GRADES = ['6th Grade', '7th Grade', '8th Grade (Beyond!)'] as const;
export type Grade = (typeof GRADES)[number];

export type Season = {
  Season: string; Year?: number; Active?: boolean; 'Registration Open'?: boolean; 'Summer Number'?: number;
  'TT Price'?: number; 'Beyond Price'?: number; 'Deposit Per Girl'?: number;
  'TT Start'?: string; 'TT End'?: string; 'Beyond Start'?: string; 'Beyond End'?: string;
  Hours?: string; Location?: string; 'Bunk Capacity'?: number; 'Payment Link'?: string; 'Video URL'?: string; 'Camp Details'?: string;
  Bunks?: string[]; Registrations?: string[]; 'Staff Applications'?: string[]; Announcements?: string[]; Schedule?: string[]; Albums?: string[];
  Payments?: string[]; 'To Order'?: string[]; Tasks?: string[];
};

export const programFor = (g?: string) => (g?.startsWith('8') ? 'Totally Teens Beyond' : 'Totally Teens');
export const priceFor = (s: Season, g?: string) => (g?.startsWith('8') ? s['Beyond Price'] : s['TT Price']) ?? 0;
export const shortGrade = (g?: string) => (g ? g.replace(' Grade', '').replace(' (Beyond!)', '') : '');

export const getActiveSeason = cache(async (): Promise<Rec<Season> | null> => {
  const rows = await list<Season>('Seasons', { filterByFormula: '{Active}', maxRecords: 1 });
  return rows[0] ?? null;
});

export const listSeasons = cache(async () => list<Season>('Seasons', { sort: [{ field: 'Year', direction: 'desc' }] }));

export type Viewer = {
  email: string;
  name: string;
  isDirector: boolean;
  staff: Rec | null;         // Staff record (if any)
  isActiveStaff: boolean;    // accepted for the active season
  application: Rec | null;   // this season's staff application
  family: Rec | null;        // Families record (if any)
};

/** Who is logged in, and what they may see. Always checked on the server. */
export const getViewer = cache(async (): Promise<Viewer | null> => {
  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress?.toLowerCase();
  if (!user || !email) return null;
  const season = await getActiveSeason();
  const [staffRows, famRows] = await Promise.all([
    list('Staff', { filterByFormula: `LOWER({Login Email})=${q(email)}`, maxRecords: 1 }),
    list('Families', { filterByFormula: `LOWER({Login Email})=${q(email)}`, maxRecords: 1 }),
  ]);
  const staff = staffRows[0] ?? null;
  let application: Rec | null = null;
  if (staff && season) {
    const apps = await byIds('Staff Applications', staff.fields['Staff Applications'] || []);
    application = apps.find((a) => (a.fields.Season || []).includes(season.id)) ?? null;
  }
  const isDirector = !!staff?.fields['Is Director'];
  return {
    email,
    name: user.firstName || staff?.fields['Full Name'] || famRows[0]?.fields['Family Name'] || '',
    isDirector,
    staff,
    isActiveStaff: isDirector || application?.fields.Status === 'Accepted',
    application,
    family: famRows[0] ?? null,
  };
});

/** This season's registrations for a family, each with its camper and bunk. */
export async function familyRegistrations(family: Rec, seasonId: string) {
  const regs = (await byIds('Registrations', family.fields.Registrations || [])).filter((r) => (r.fields.Season || []).includes(seasonId));
  const campers = await byIds('Campers', regs.flatMap((r) => r.fields.Camper || []));
  const bunks = await byIds('Bunks', regs.flatMap((r) => r.fields.Bunk || []));
  return regs.map((r) => ({
    reg: r,
    camper: campers.find((c) => (r.fields.Camper || []).includes(c.id)) ?? null,
    bunk: bunks.find((b) => (r.fields.Bunk || []).includes(b.id)) ?? null,
  }));
}

/** Can this viewer open this bunk page? Parents: a daughter is In this bunk. Staff: assigned. Director: always. */
export async function canSeeBunk(v: Viewer, bunk: Rec) {
  if (v.isDirector) return true;
  if (v.staff && v.isActiveStaff) {
    if ((bunk.fields.Counselors || []).includes(v.staff.id)) return true;
    if ((v.application?.fields['Assigned Bunk'] || []).includes(bunk.id)) return true;
    if (['Head Counselor', 'Media'].includes(v.application?.fields.Position)) return true;
  }
  if (v.family) {
    const regs = await byIds('Registrations', bunk.fields.Registrations || []);
    return regs.some((r) => (r.fields.Family || []).includes(v.family!.id) && r.fields.Status === 'In');
  }
  return false;
}

/** Announcements visible to a set of grades / bunks / staff for the active season. */
export async function announcementsFor(season: Rec<Season>, opts: { grades?: string[]; bunkIds?: string[]; staff?: boolean; all?: boolean }) {
  const rows = await byIds('Announcements', season.fields.Announcements || []);
  const now = Date.now();
  return rows
    .filter((a) => a.fields.Status === 'Posted' || (a.fields.Status === 'Scheduled' && a.fields['Post At'] && Date.parse(a.fields['Post At']) <= now))
    .filter((a) => {
      if (opts.all) return true;
      const aud: string[] = a.fields.Audience || [];
      const bunks: string[] = a.fields.Bunks || [];
      if (opts.staff && aud.includes('Staff')) return true;
      if (!opts.staff && aud.includes('All parents')) return true;
      if (opts.grades?.some((g) => aud.includes(g))) return true;
      if (opts.bunkIds?.some((b) => bunks.includes(b))) return true;
      return false;
    })
    .sort((a, b) => Number(!!b.fields.Pinned) - Number(!!a.fields.Pinned) || Date.parse(b.fields['Post At'] || b.createdTime) - Date.parse(a.fields['Post At'] || a.createdTime));
}

/** Schedule for parents (confirmed only) or staff (also "Maybe"). Ideas and undated items never show. */
export async function scheduleFor(season: Rec<Season>, grade?: string, opts: { staff?: boolean } = {}) {
  const rows = await byIds('Schedule', season.fields.Schedule || []);
  const hidden = opts.staff ? ['Idea'] : ['Idea', 'Maybe'];
  return rows
    .filter((s) => s.fields.Date && !hidden.includes(s.fields['Planning Status']))
    .filter((s) => !grade || (s.fields.Who || []).length === 0 || (s.fields.Who || []).includes(grade))
    .sort((a, b) => String(a.fields.Date).localeCompare(String(b.fields.Date)) || String(a.fields.Start || '').localeCompare(String(b.fields.Start || '')));
}

export { get, list, byIds };

/** Questions for the home page and Camp info page, editable in the FAQ table. */
export const getFaq = cache(async () => {
  try {
    return await list('FAQ', { filterByFormula: '{Show}', sort: [{ field: 'Order' }] });
  } catch { return []; }
});
