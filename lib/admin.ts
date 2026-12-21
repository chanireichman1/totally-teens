import 'server-only';
import { byIds, getActiveSeason, GRADES } from './data';

/** Everything the director screens need about this season's registrations. */
export async function seasonRegistrations() {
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
}

/** Records in any table linked to the active season through its "Season" field. */
export async function seasonLinked(table: string, seasonName: string, sort?: { field: string; direction?: 'asc' | 'desc' }[]) {
  const { list, q } = await import('./airtable');
  return list(table, { filterByFormula: `FIND(${q(seasonName)}, ARRAYJOIN({Season}))`, sort });
}
