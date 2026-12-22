import Link from 'next/link';
import { allSeasonStats, type SeasonStats } from '@/lib/history';
import { SubmitButton } from '@/components/Feedback';
import { saveExpense, setActivityCost } from '../actions';
import { nis, fmtDate, actHref } from '@/lib/format';

const COLORS = ['#E5177E', '#27378F', '#8C93B8', '#C9CFE6']; // this year, last year, older
const CATS = ['Staff', 'Location', 'Transport', 'Food', 'Insurance', 'Printing & media', 'Prizes & gifts', 'Activity', 'Supplies', 'Other'];
const pct = (a: number, b: number) => (b ? Math.round(((a - b) / b) * 100) : 0);

/** Sign-ups so far, lined up by "days before camp" so years compare fairly. */
function SignupChart({ seasons, todayBefore }: { seasons: SeasonStats[]; todayBefore: number | null }) {
  const W = 920, H = 300, L = 44, R = 110, T = 16, B = 36;
  const maxBefore = Math.max(60, ...seasons.flatMap((s) => s.signups.map((x) => x.before)), todayBefore || 0) + 10;
  const maxY = Math.max(10, ...seasons.map((s) => s.girls));
  const x = (before: number) => L + ((maxBefore - before) / maxBefore) * (W - L - R);
  const y = (n: number) => T + (1 - n / maxY) * (H - T - B);
  const start = seasons[0]?.start;
  const ticks: number[] = [];
  for (let b = Math.floor(maxBefore / 30) * 30; b >= 0; b -= 30) ticks.push(b);
  const label = (b: number) => (b === 0 ? 'Camp' : start ? new Date(new Date(start + 'T12:00:00').getTime() - b * 864e5).toLocaleDateString('en-US', { month: 'short' }) : `${Math.round(b / 30)} mo`);
  const yTicks = [0, Math.round(maxY / 2), maxY];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', height: 'auto' }} role="img" aria-label="Sign-ups over time, this year compared with earlier years">
      {yTicks.map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#EEF0F7" /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize="12" fill="#6B7299">{t}</text></g>)}
      {ticks.map((b) => <text key={b} x={x(b)} y={H - 12} textAnchor="middle" fontSize="12" fill="#6B7299">{label(b)}</text>)}
      {todayBefore !== null && todayBefore >= 0 && <g><line x1={x(todayBefore)} x2={x(todayBefore)} y1={T} y2={H - B} stroke="#E5177E" strokeDasharray="4 4" /><text x={x(todayBefore) + 6} y={T + 12} fontSize="12" fontWeight="700" fill="#B30D5F">Today</text></g>}
      {[...seasons].reverse().map((s) => {
        const i = seasons.indexOf(s);
        const c = COLORS[Math.min(i, COLORS.length - 1)];
        const pts = s.signups.map((p, k) => ({ b: p.before, n: k + 1, d: p.date }));
        if (!pts.length) return null;
        const startB = Math.max(...pts.map((p) => p.b));
        let d = `M${x(startB)},${y(0)}`;
        pts.forEach((p, k) => { d += ` L${x(p.b)},${y(k)} L${x(p.b)},${y(p.n)}`; });
        const last = pts[pts.length - 1];
        const endB = i === 0 && todayBefore !== null ? Math.max(0, todayBefore) : 0;
        d += ` L${x(Math.min(last.b, endB))},${y(last.n)}`;
        return (
          <g key={s.name}>
            <path d={d} fill="none" stroke={c} strokeWidth={i === 0 ? 3 : 2} strokeLinejoin="round" />
            {pts.map((p) => <circle key={p.n} cx={x(p.b)} cy={y(p.n)} r="8" fill="transparent"><title>{`${s.name}: ${p.n} girls by ${fmtDate(p.d, { month: 'short', day: 'numeric', year: 'numeric' })}`}</title></circle>)}
            <text x={x(Math.min(last.b, endB)) + 8} y={y(last.n) + 4} fontSize="13" fontWeight="800" fill={c}>{s.name.replace('Summer ', '')} · {last.n}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default async function Insights({ searchParams }: { searchParams: Promise<{ costs?: string }> }) {
  const sp = await searchParams;
  const all = (await allSeasonStats()).filter((s) => s.year).sort((a, b) => b.year - a.year);
  const [cur, prev] = all;
  if (!cur) return <h1 className="page-title">No seasons yet</h1>;
  const now = Date.now();
  const todayBefore = cur.start ? Math.round((new Date(cur.start + 'T12:00:00').getTime() - now) / 864e5) : null;
  const byNow = (s?: SeasonStats) => (s && todayBefore !== null ? s.signups.filter((x) => x.before >= todayBefore).length : 0);
  const curNow = byNow(cur), prevNow = byNow(prev);
  const back = prev ? [...cur.campers].filter((c) => prev.campers.has(c)).length : 0;
  const prevEligible = prev ? prev.regs.filter((r) => !String(r.fields.Grade).startsWith('8')).length : 0;
  const costSeason = all.find((s) => s.season.id === sp.costs) || prev || cur;
  const noCosts = all.filter((s) => s.costs === 0 && s !== cur);

  return (
    <>
      <div className="ahead">
        <div><span className="script">Insights</span><h1>Year over year</h1><p>How sign-ups and money compare with earlier summers. Years are lined up by days before camp starts.</p></div>
      </div>

      <div className="kpis">
        <div className="kpi pinkk"><span className="lbl">Signed up so far</span><b>{curNow}</b><span className="sub">{cur.name}{todayBefore !== null && todayBefore > 0 ? ` · ${todayBefore} days to camp` : ''}</span></div>
        {prev && <div className="kpi"><span className="lbl">{prev.name} at this point</span><b>{prevNow}</b><span className={`sub ${curNow >= prevNow ? 'ok' : 'warn'}`}>{curNow === prevNow ? 'Same as last year' : curNow > prevNow ? `You're ${curNow - prevNow} ahead` : `${prevNow - curNow} behind`}</span></div>}
        {prev && <div className="kpi"><span className="lbl">{prev.name} final</span><b>{prev.girls}</b><span className="sub">{cur.girls ? `${Math.round((cur.girls / prev.girls) * 100)}% reached` : 'girls'}</span></div>}
        {prev && <div className="kpi"><span className="lbl">Came back from last year</span><b>{back}</b><span className="sub pink">of {prevEligible} who could ({prevEligible ? Math.round((back / prevEligible) * 100) : 0}%)</span></div>}
      </div>

      <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0 }}>Sign-ups over time</h2>
          <span style={{ display: 'flex', gap: 16, fontSize: 13, fontWeight: 700 }}>{all.map((s, i) => <span key={s.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}><span style={{ width: 14, height: 3, background: COLORS[Math.min(i, 3)], borderRadius: 2 }} />{s.name}</span>)}</span>
        </div>
        <SignupChart seasons={all} todayBefore={todayBefore} />
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>Each step is a girl who applied. Cancelled applications aren&apos;t counted. Hover a step to see the date.</p>
      </section>

      <section className="card" style={{ padding: 0 }}>
        <h2 style={{ margin: 0, padding: '18px 22px 0' }}>Who signed up</h2>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>SEASON</th><th>GIRLS</th><th>6TH</th><th>7TH</th><th>8TH · BEYOND</th><th>NEW</th><th>RETURNING</th><th>FIRST SIGN-UP</th></tr></thead>
          <tbody>{all.map((s) => (
            <tr key={s.name}><td style={{ fontWeight: 700 }}>{s.name}</td><td><b>{s.girls}</b></td>{s.grades.map((g, i) => <td key={i}>{g}</td>)}<td>{s.girls - s.returning}</td><td>{s.returning}</td>
              <td className="muted">{s.signups[0] ? `${fmtDate(s.signups[0].date, { month: 'short', day: 'numeric', year: 'numeric' })} · ${s.signups[0].before} days before camp` : '—'}</td></tr>
          ))}</tbody>
        </table></div>
      </section>

      <div className="ahead" style={{ marginTop: 12 }}><div><span className="script">Money</span><h1 style={{ fontSize: 32 }}>Budget by year</h1><p>Income from registrations against everything camp cost, with the length of camp and number of activities so years compare fairly.</p></div></div>
      {noCosts.length > 0 && <div className="notice" style={{ background: '#FFF6D6', color: '#7A5600' }}>{noCosts.map((s) => s.name).join(', ')} {noCosts.length === 1 ? 'has' : 'have'} no costs recorded yet, so profit there is just income. Add them below and the comparison fills in.</div>}

      <section className="card" style={{ padding: 0 }}>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>SEASON</th><th>CAMP DAYS</th><th>GIRLS</th><th>ACTIVITIES</th><th>INCOME</th><th>ACTIVITIES ₪</th><th>SHOPPING ₪</th><th>OTHER ₪</th><th>TOTAL COSTS</th><th>PROFIT</th><th>PER GIRL</th><th>PER DAY</th></tr></thead>
          <tbody>{all.map((s, i) => {
            const p = all[i + 1];
            const ch = (a: number, b?: number) => (p && b ? <div className="muted" style={{ fontSize: 11.5, color: a >= b ? '#17663D' : '#A1201A' }}>{a >= b ? '▲' : '▼'} {Math.abs(pct(a, b))}%</div> : null);
            return (
              <tr key={s.name}>
                <td style={{ fontWeight: 700 }}><a href={`?costs=${s.season.id}#costs`} className="namelink">{s.name}</a>{s === cur && <div className="muted" style={{ fontSize: 11.5 }}>so far</div>}</td>
                <td>{s.days || '—'}</td><td>{s.girls}{ch(s.girls, p?.girls)}</td><td>{s.schedule.length}</td>
                <td>{nis(s.income)}{ch(s.income, p?.income)}</td>
                <td>{nis(s.activityCost)}</td><td>{nis(s.shoppingCost)}</td><td>{nis(s.otherCost)}</td>
                <td style={{ fontWeight: 700 }}>{nis(s.costs)}</td>
                <td style={{ fontWeight: 700, color: s.profit < 0 ? '#A1201A' : '#17663D' }}>{nis(s.profit)}</td>
                <td>{nis(s.perGirl)}</td><td>{nis(s.perDay)}</td>
              </tr>
            );
          })}</tbody>
        </table></div>
      </section>

      <div className="row">
        <section className="card main-col" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h2 style={{ margin: 0 }}>Income and costs</h2>
          {(() => {
            const max = Math.max(1, ...all.flatMap((s) => [s.income, s.costs]));
            return [...all].reverse().map((s) => (
              <div key={s.name} style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 12, alignItems: 'center' }}>
                <b>{s.name}</b>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ height: 14, width: `${(s.income / max) * 85}%`, minWidth: 2, background: 'var(--navy)', borderRadius: 4 }} /><span style={{ fontSize: 12.5, fontWeight: 700 }}>{nis(s.income)} in</span></div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}><span style={{ height: 14, width: `${(s.costs / max) * 85}%`, minWidth: 2, background: 'var(--pink)', borderRadius: 4 }} /><span style={{ fontSize: 12.5, fontWeight: 700 }}>{nis(s.costs)} out</span></div>
                </div>
              </div>
            ));
          })()}
        </section>
        <section className="card side-col" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ margin: 0 }}>Kinds of activities</h2>
          <table className="tbl"><thead><tr><th></th>{all.map((s) => <th key={s.name}>{s.year}</th>)}</tr></thead>
            <tbody>{['Regular day', 'Trip day', 'Theme day', 'Overnight', 'Evening event'].map((t) => (
              <tr key={t}><td style={{ fontWeight: 700 }}>{t}</td>{all.map((s) => <td key={s.name}>{s.byType.find(([k]) => k === t)?.[1] || 0}</td>)}</tr>
            ))}</tbody></table>
        </section>
      </div>

      <section id="costs" className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
          <h2 style={{ margin: 0 }}>Activities and their costs</h2>
          <div className="tabs">{all.map((s) => <a key={s.name} href={`?costs=${s.season.id}#costs`} className={costSeason === s ? 'on' : ''}>{s.name}</a>)}</div>
        </div>
        <p className="muted" style={{ margin: 0, fontSize: 14 }}>Fill in what each activity cost{costSeason !== cur ? ' last time' : ''} (tickets, venue, food). Shopping and other costs linked to it are added on.</p>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>DAY</th><th>ACTIVITY</th><th>KIND</th><th>ACTIVITY COST</th><th>WITH SHOPPING & EXTRAS</th></tr></thead>
          <tbody>{[...costSeason.schedule].sort((a, b) => String(a.fields.Date).localeCompare(String(b.fields.Date))).map((a) => (
            <tr key={a.id}>
              <td className="muted" style={{ whiteSpace: 'nowrap' }}>{fmtDate(a.fields.Date, { weekday: 'short', month: 'short', day: 'numeric' })}</td>
              <td>{costSeason === cur ? <Link className="namelink" href={actHref(a)}>{a.fields.Activity}</Link> : <b>{a.fields.Activity}</b>}</td>
              <td className="muted">{a.fields.Type}</td>
              <td><form action={setActivityCost} style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input type="hidden" name="id" value={a.id} />
                <input name="cost" type="number" defaultValue={a.fields.Cost ?? ''} placeholder="₪" aria-label="Cost" style={{ width: 90, padding: 6, borderRadius: 8, border: '1px solid var(--field)' }} />
                <select name="basis" defaultValue={a.fields['Cost Basis'] || 'Total'} aria-label="Cost is" style={{ padding: 6, borderRadius: 8, border: '1px solid var(--field)' }}><option>Total</option><option>Per camper</option></select>
                <SubmitButton className="btn btn-ghost btn-sm">Save</SubmitButton>
              </form></td>
              <td style={{ fontWeight: 700 }}>{nis(costSeason.costPerActivity(a.id))}</td>
            </tr>
          ))}</tbody>
        </table></div>
        {costSeason.schedule.length === 0 && <p className="muted">No activities with a day for this season.</p>}

        <form action={saveExpense} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end', borderTop: '1px solid #EEF0F7', paddingTop: 14 }}>
          <input type="hidden" name="season" value={costSeason.season.id} />
          <b style={{ flex: '1 1 100%' }}>Add another {costSeason.name} cost (staff pay, hall, buses, insurance…)</b>
          <label className="f" style={{ flex: 2, minWidth: 180 }}>What<input name="expense" required placeholder="e.g. Counselor salaries" /></label>
          <label className="f" style={{ width: 160 }}>Category<select name="category">{CATS.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="f" style={{ width: 120 }}>Amount (₪)<input name="amount" type="number" required /></label>
          <label className="f" style={{ width: 130 }}>Amount is<select name="basis"><option>Total</option><option>Per camper</option></select></label>
          <input type="hidden" name="paid" value="1" />
          <SubmitButton className="btn btn-pink" done="Cost added">Add cost</SubmitButton>
        </form>
        {costSeason.expenses.length > 0 && <p className="muted" style={{ margin: 0, fontSize: 13 }}>Other costs recorded: {costSeason.expenses.map((e) => `${e.fields.Expense} ${nis(e.fields.Amount)}`).join(' · ')}</p>}
      </section>
    </>
  );
}
