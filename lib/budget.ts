import 'server-only';
import { seasonRegistrations, seasonLinked } from './admin';
import type { Rec } from './airtable';

export type Line = {
  id: string; name: string; source: 'Activity' | 'Shopping' | 'Expense'; category: string;
  amount: number; basis: 'Total' | 'Per camper'; total: number; date?: string; activityId?: string;
  spent: boolean; // money already out (expense paid, item ordered/arrived)
  status?: string;
};

/** Every cost of the season in one list: activity costs, shopping items and other expenses. */
export async function seasonBudget() {
  const data = await seasonRegistrations();
  if (!data) return null;
  const { season, active } = data;
  const name = season.fields.Season;
  const [schedule, shopping, expenses, payments] = await Promise.all([
    seasonLinked('Schedule', name), seasonLinked('To Order', name), seasonLinked('Expenses', name), seasonLinked('Payments', name),
  ]);
  const girls = active.length; // registered and not cancelled
  const tot = (amount: number, basis?: string) => (basis === 'Per camper' ? amount * girls : amount);

  const lines: Line[] = [
    ...schedule.filter((a) => a.fields.Cost && a.fields.Date).map((a): Line => ({
      id: a.id, name: a.fields.Activity, source: 'Activity', category: 'Activities', amount: a.fields.Cost, basis: a.fields['Cost Basis'] || 'Total',
      total: tot(a.fields.Cost, a.fields['Cost Basis']), date: a.fields.Date, activityId: a.id, spent: a.fields['Planning Status'] === 'Booked', status: a.fields['Planning Status'] || 'Confirmed',
    })),
    ...shopping.filter((i) => i.fields.Cost).map((i): Line => {
      const act = schedule.find((a) => (i.fields.Schedule || []).includes(a.id));
      return {
        id: i.id, name: i.fields.Item, source: 'Shopping', category: 'Supplies', amount: i.fields.Cost, basis: i.fields['Cost Basis'] || 'Total',
        total: tot(i.fields.Cost, i.fields['Cost Basis']), date: act?.fields.Date, activityId: act?.id, spent: ['Ordered', 'Arrived'].includes(i.fields.Status), status: i.fields.Status || 'To buy',
      };
    }),
    ...expenses.map((e): Line => {
      const act = schedule.find((a) => (e.fields.Schedule || []).includes(a.id));
      return {
        id: e.id, name: e.fields.Expense, source: 'Expense', category: e.fields.Category || 'Other', amount: e.fields.Amount || 0, basis: e.fields['Cost Basis'] || 'Total',
        total: tot(e.fields.Amount || 0, e.fields['Cost Basis']), date: e.fields.Date || act?.fields.Date, activityId: act?.id, spent: !!e.fields.Paid,
      };
    }),
  ];

  const income = active.reduce((a, r) => a + (r.reg.fields.Price || 0), 0);
  const collected = payments.reduce((a, p) => a + (p.fields.Amount || 0), 0);
  const costs = lines.reduce((a, l) => a + l.total, 0);
  const spent = lines.filter((l) => l.spent).reduce((a, l) => a + l.total, 0);
  const byCategory = Object.entries(lines.reduce<Record<string, number>>((m, l) => ((m[l.category] = (m[l.category] || 0) + l.total), m), {}))
    .map(([category, total]) => ({ category, total })).sort((a, b) => b.total - a.total);
  const perActivity = (id: string) => lines.filter((l) => l.activityId === id).reduce((a, l) => a + l.total, 0);

  return { season, girls, lines, income, collected, costs, spent, profit: income - costs, byCategory, schedule, shopping, expenses: expenses as Rec[], perActivity };
}
