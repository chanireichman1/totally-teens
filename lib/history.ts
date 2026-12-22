import 'server-only';
import { cache } from 'react';
import { byIds, listSeasons, type Season } from './data';
import type { Rec } from './airtable';

const day = (iso: string) => new Date(iso.slice(0, 10) + 'T12:00:00Z').getTime();

/** Camp days (Sunday–Thursday) between the earliest start and the latest end of a season. */
function campDays(f: Season) {
  const s = [f['TT Start'], f['Beyond Start']].filter(Boolean).sort()[0];
  const e = [f['TT End'], f['Beyond End']].filter(Boolean).sort().reverse()[0];
  if (!s || !e) return 0;
  let n = 0;
  for (let t = day(s); t <= day(e); t += 864e5) if (new Date(t).getUTCDay() <= 4) n++;
  return n;
}

export type SeasonStats = Awaited<ReturnType<typeof statsFor>>;

/** Everything about one season needed to compare years: sign-ups over time, money in, money out. */
async function statsFor(season: Rec<Season>) {
  const f = season.fields;
  const [regs, schedule, shopping, expenses, payments] = await Promise.all([
    byIds('Registrations', f.Registrations || []), byIds('Schedule', (f as any).Schedule || []), byIds('To Order', (f as any)['To Order'] || []),
    byIds('Expenses', (f as any).Expenses || []), byIds('Payments', (f as any).Payments || []),
  ]);
  const active = regs.filter((r) => r.fields.Status !== 'Cancelled');
  const start = [f['TT Start'], f['Beyond Start']].filter(Boolean).sort()[0] as string | undefined;
  // days before camp started that each girl signed up (negative = before)
  const signups = active.map((r) => String(r.fields['Submitted At'] || r.createdTime)).sort()
    .map((d) => ({ date: d.slice(0, 10), before: start ? Math.round((day(start) - day(d)) / 864e5) : 0 }));
  const girls = active.length;
  const tot = (amount: number, basis?: string) => (basis === 'Per camper' ? amount * girls : amount);
  const dated = schedule.filter((a) => a.fields.Date);
  const activityCost = dated.reduce((a, x) => a + tot(x.fields.Cost || 0, x.fields['Cost Basis']), 0);
  const shoppingCost = shopping.reduce((a, x) => a + tot(x.fields.Cost || 0, x.fields['Cost Basis']), 0);
  const otherCost = expenses.reduce((a, x) => a + tot(x.fields.Amount || 0, x.fields['Cost Basis']), 0);
  const costs = activityCost + shoppingCost + otherCost;
  const income = active.reduce((a, r) => a + (r.fields.Price || 0), 0);
  const collected = payments.reduce((a, p) => a + (p.fields.Amount || 0), 0);
  const days = campDays(f);
  const byType = Object.entries(dated.reduce<Record<string, number>>((m, a) => ((m[a.fields.Type || 'Regular day'] = (m[a.fields.Type || 'Regular day'] || 0) + 1), m), {}));
  const grades = ['6th Grade', '7th Grade', '8th Grade (Beyond!)'].map((g) => active.filter((r) => r.fields.Grade === g).length);
  const returning = active.filter((r) => r.fields['New or Returning'] === 'Returning').length;
  const campers = new Set(active.flatMap((r) => r.fields.Camper || []));
  return {
    season, name: f.Season, year: f.Year as number, start, days, girls, regs: active, signups, schedule: dated, shopping, expenses,
    activityCost, shoppingCost, otherCost, costs, income, collected, profit: income - costs, byType, grades, returning, campers,
    perGirl: girls ? Math.round(costs / girls) : 0, perDay: days ? Math.round(costs / days) : 0,
    costPerActivity: (id: string) => {
      const a = dated.find((x) => x.id === id);
      const own = a ? tot(a.fields.Cost || 0, a.fields['Cost Basis']) : 0;
      const sh = shopping.filter((x) => (x.fields.Schedule || []).includes(id)).reduce((s, x) => s + tot(x.fields.Cost || 0, x.fields['Cost Basis']), 0);
      const ex = expenses.filter((x) => (x.fields.Schedule || []).includes(id)).reduce((s, x) => s + tot(x.fields.Amount || 0, x.fields['Cost Basis']), 0);
      return own + sh + ex;
    },
  };
}

/** All seasons, newest first. */
export const allSeasonStats = cache(async () => {
  const seasons = await listSeasons();
  return Promise.all(seasons.map(statsFor));
});
