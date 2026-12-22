import RemoveButton from '@/components/RemoveButton';
import { SubmitButton } from '@/components/Feedback';
import Link from 'next/link';
import { seasonBudget } from '@/lib/budget';
import { saveExpense } from '../actions';
import { nis, fmtDate } from '@/lib/format';

const CATS = ['Staff', 'Location', 'Transport', 'Food', 'Insurance', 'Printing & media', 'Prizes & gifts', 'Activity', 'Supplies', 'Other'];
const sel = { padding: 6, borderRadius: 8, border: '1px solid var(--field)' } as const;
const label = { fontSize: 13, fontWeight: 700 } as const;

export default async function Budget({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const sp = await searchParams;
  const b = await seasonBudget();
  if (!b) return <h1 className="page-title">No active season</h1>;
  const { girls, lines, income, collected, costs, spent, profit, byCategory, schedule } = b;
  const perGirl = girls ? Math.round(costs / girls) : 0;
  const maxCat = Math.max(1, ...byCategory.map((c) => c.total));

  // Cost per camp day (activities + anything linked to them or dated)
  const days = Object.entries(lines.filter((l) => l.date).reduce<Record<string, number>>((m, l) => ((m[l.date!] = (m[l.date!] || 0) + l.total), m), {})).sort(([a], [b2]) => a.localeCompare(b2));
  const maxDay = Math.max(1, ...days.map(([, v]) => v));

  const show = sp.show || 'all';
  const shown = lines.filter((l) => show === 'all' || (show === 'unpaid' ? !l.spent : l.source.toLowerCase() === show)).sort((a, c) => c.total - a.total);
  const actName = (id?: string) => schedule.find((a) => a.id === id)?.fields.Activity;

  return (
    <>
      <div className="ahead"><div><span className="script">Planning</span><h1>Budget</h1>
        <p>Every cost in one place: activity costs from the schedule, shopping items and other expenses. Per-camper costs are multiplied by {girls} girls (registered, not cancelled). Activity ideas without a date are not counted.</p></div></div>

      <div className="kpis">
        <div className="kpi"><span className="muted" style={label}>Expected income</span><b>{nis(income)}</b><span className="muted" style={label}>{nis(collected)} collected</span></div>
        <div className="kpi"><span className="muted" style={label}>Planned costs</span><b>{nis(costs)}</b><span className="muted" style={label}>{nis(spent)} already spent</span></div>
        <div className="kpi"><span className="muted" style={label}>Expected profit</span><b style={{ color: profit < 0 ? '#A1201A' : undefined }}>{nis(profit)}</b><span className="muted" style={label}>{income ? Math.round((profit / income) * 100) : 0}% of income</span></div>
        <div className="kpi"><span className="muted" style={label}>Cost per girl</span><b>{nis(perGirl)}</b><span className="muted" style={label}>per girl who is in</span></div>
      </div>

      <div className="row">
        <section className="card main-col">
          <h2 style={{ margin: 0 }}>Costs by category</h2>
          {byCategory.length === 0 && <p className="muted">No costs yet. Add costs to activities, shopping items, or below.</p>}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {byCategory.map((c) => (
              <div key={c.category} className="hbar" title={`${c.category}: ${nis(c.total)} (${costs ? Math.round((c.total / costs) * 100) : 0}%)`}>
                <span>{c.category}</span>
                <div className="hbar-track"><div style={{ width: `${(c.total / maxCat) * 100}%` }} /></div>
                <b>{nis(c.total)}</b>
              </div>
            ))}
          </div>
        </section>
        <section className="card side-col" style={{ gap: 18 }}>
          <h2 style={{ margin: 0 }}>Money in and out</h2>
          {[['Collected from parents', collected, income], ['Spent so far', spent, costs]].map(([l, v, of]) => (
            <div key={l as string} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, fontWeight: 700 }}><span>{l}</span><span>{nis(v as number)} <span className="muted">of {nis(of as number)}</span></span></div>
              <div className="bar"><span style={{ width: `${Math.min(100, ((v as number) / Math.max(1, of as number)) * 100)}%`, background: 'var(--navy)' }} /></div>
            </div>
          ))}
          <p className="muted" style={{ margin: 0, fontSize: 13 }}>Spent = expenses marked paid, shopping ordered or arrived, activities marked Booked.</p>
        </section>
      </div>

      {days.length > 0 && (
        <section className="card">
          <h2 style={{ margin: 0 }}>Cost per camp day</h2>
          <div className="cols">
            {days.map(([d, v]) => (
              <div key={d} className="col" title={`${fmtDate(d, { weekday: 'short', month: 'short', day: 'numeric' })}: ${nis(v)}`}>
                <span className="v">{v >= 1000 ? `${Math.round(v / 100) / 10}k` : v}</span>
                <div style={{ height: `${(v / maxDay) * 140}px` }} />
                <span className="d">{fmtDate(d)}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <form action={saveExpense} className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', padding: '18px 22px' }}>
        <label className="f" style={{ flex: 2, minWidth: 180 }}>New expense<input name="expense" required placeholder="e.g. Hall rental, staff salaries, insurance" /></label>
        <label className="f" style={{ width: 150 }}>Category<select name="category">{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="f" style={{ width: 110 }}>Amount (₪)<input name="amount" type="number" required /></label>
        <label className="f" style={{ width: 130 }}>Amount is<select name="basis"><option>Total</option><option>Per camper</option></select></label>
        <label className="f" style={{ width: 150 }}>Date<input name="date" type="date" /></label>
        <label className="f" style={{ width: 140 }}>Vendor<input name="vendor" /></label>
        <label className="check" style={{ fontSize: 14, marginBottom: 10 }}><input type="checkbox" name="paid" /> Paid</label>
        <SubmitButton className="btn btn-pink" done="Expense added">Add expense</SubmitButton>
      </form>

      <section className="card" style={{ padding: 0 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px 0', flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0 }}>Every cost</h2>
          <div className="tabs">{[['all', 'All'], ['activity', 'Activities'], ['shopping', 'Shopping'], ['expense', 'Other expenses'], ['unpaid', 'Not paid yet']].map(([k, l]) => <a key={k} href={`?show=${k}`} className={show === k ? 'on' : ''}>{l}</a>)}</div>
        </div>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>COST</th><th>CATEGORY</th><th>ACTIVITY / DATE</th><th>AMOUNT</th><th>TOTAL</th><th>PAID</th><th></th></tr></thead>
          <tbody>{shown.map((l) => (
            <tr key={l.id}>
              <td style={{ fontWeight: 700 }}>{l.name}<div className="muted" style={{ fontSize: 12, fontWeight: 400 }}>{l.source === 'Expense' ? 'Expense' : l.source === 'Shopping' ? <Link href="/admin/shopping">Shopping list</Link> : <Link href={`/admin/schedule?edit=${l.id}`}>Schedule</Link>}</div></td>
              <td>{l.category}</td>
              <td>{l.activityId && l.source !== 'Activity' ? <Link className="namelink" href={`/admin/schedule?edit=${l.activityId}`}>{actName(l.activityId)}</Link> : null}{l.date ? <div className="muted" style={{ fontSize: 12 }}>{fmtDate(l.date)}</div> : null}</td>
              <td style={{ whiteSpace: 'nowrap' }}>{nis(l.amount)}{l.basis === 'Per camper' ? ' /girl' : ''}</td>
              <td style={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{nis(l.total)}</td>
              <td>{l.source === 'Expense' ? (
                <form action={saveExpense}><input type="hidden" name="id" value={l.id} /><input type="hidden" name="paid" value={l.spent ? '0' : '1'} /><button className={`btn btn-sm ${l.spent ? 'btn-ghost' : 'btn-navy'}`}>{l.spent ? 'Paid ✓' : 'Mark paid'}</button></form>
              ) : <span className={`pill ${l.spent ? 'pill-green' : 'pill-gray'}`}>{l.status}</span>}</td>
              <td style={{ textAlign: 'right' }}>{l.source === 'Expense' ? <RemoveButton table="Expenses" id={l.id} what="this expense" label="×" className="xbtn" /> : l.source === 'Shopping' ? <RemoveButton table="To Order" id={l.id} what="this item" label="×" className="xbtn" /> : null}</td>
            </tr>
          ))}</tbody>
          {shown.length > 0 && <tfoot><tr><td colSpan={4} style={{ fontWeight: 700, padding: '14px 22px' }}>Total</td><td style={{ fontWeight: 800 }}>{nis(shown.reduce((a, l) => a + l.total, 0))}</td><td /><td /></tr></tfoot>}
        </table></div>
        {shown.length === 0 && <p className="muted" style={{ padding: 24 }}>Nothing here.</p>}
      </section>
    </>
  );
}
