import 'server-only';
import { cache } from 'react';
import { byIds, getActiveSeason, GRADES } from './data';

/** Everything the director screens need about this season's registrations. */
export const seasonRegistrations = cache(async () => {
  const season = await getActiveSeason();
  if (!season) return null;
  const regs = await byIds('Registrations', season.fields.Registrations || []);
  const [campers, families, bunks] = await Promise.all([
    byIds('Campers', regs.flatMap((r) => r.fields.Camper || [])),
    byIds('Families', regs.flatMap((r) => r.fields.Family || [])),
    byIds('Bunks', season.fields.Bunks || []),
  ]);
  const rows = regs
    .map((r) => ({
      reg: r,
      camper: campers.find((c) => (r.fields.Camper || []).includes(c.id)),
      family: families.find((f) => (r.fields.Family || []).includes(f.id)),
      bunk: bunks.find((b) => (r.fields.Bunk || []).includes(b.id)),
    }))
    .sort((a, b) => String(b.reg.fields['Submitted At'] || b.reg.createdTime).localeCompare(String(a.reg.fields['Submitted At'] || a.reg.createdTime)));
  const active = rows.filter((r) => r.reg.fields.Status !== 'Cancelled');
  const byGrade = GRADES.map((g) => ({ grade: g, count: active.filter((r) => r.reg.fields.Grade === g).length, in: active.filter((r) => r.reg.fields.Grade === g && r.reg.fields.Status === 'In').length }));
  return { season, rows, active, bunks, byGrade };
});

/** Records in any table linked to the active season through its "Season" field. */
export async function seasonLinked(table: string, seasonName: string, sort?: { field: string; direction?: 'asc' | 'desc' }[]) {
  const { list, q } = await import('./airtable');
  return list(table, { filterByFormula: `FIND(${q(seasonName)}, ARRAYJOIN({Season}))`, sort });
}

export const STAFF_ROLES = ['Head Counselor', 'Counselor', 'Media', 'Assistant'];
export const GOOD_AT = ['Sports', 'Drama', 'Music', 'Art', 'Dance', 'Baking', 'Photography', 'Other'];
export const STAFF_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

/** This season's staff applications joined with the person and her bunk. */
export const seasonStaff = cache(async () => {
  const season = await getActiveSeason();
  if (!season) return null;
  const [apps, bunks] = await Promise.all([byIds('Staff Applications', season.fields['Staff Applications'] || []), byIds('Bunks', season.fields.Bunks || [])]);
  const people = await byIds('Staff', apps.flatMap((a) => a.fields['Staff Member'] || []));
  const rows = apps.map((app) => ({
    app,
    person: people.find((p) => (app.fields['Staff Member'] || []).includes(p.id)),
    bunk: bunks.find((b) => (app.fields['Assigned Bunk'] || []).includes(b.id)),
  }));
  const toReview = rows.filter((r) => ['Submitted', 'Under review'].includes(r.app.fields.Status));
  const accepted = rows.filter((r) => r.app.fields.Status === 'Accepted')
    .sort((a, b) => STAFF_ROLES.indexOf(a.app.fields.Position) - STAFF_ROLES.indexOf(b.app.fields.Position) || String(a.bunk?.fields['Bunk Name'] || 'zz').localeCompare(String(b.bunk?.fields['Bunk Name'] || 'zz')));
  return { season, rows, bunks, toReview, accepted };
});

/** Real medical info, not "none". */
export function medical(text?: string) {
  const t = String(text || '').trim();
  return t && !/^(none|no|n\/a|bh none|none bh|none\.?|-)$/i.test(t) ? t : '';
}
