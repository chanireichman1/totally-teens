import Link from 'next/link';
import { seasonRegistrations } from '@/lib/admin';
import { byIds, shortGrade } from '@/lib/data';
import { statusPill } from '@/components/StatusSteps';
import { recordPayment, staffDecision } from './actions';
import { nis, fmtDate } from '@/lib/format';

export default async function Overview() {
  const data = await seasonRegistrations();
  if (!data) return <h1 className="page-title">Create a season first → <Link href="/admin/seasons">Seasons</Link></h1>;
  const { season, active, byGrade } = data;
  const cap = season.fields['Bunk Capacity'] || 20;
  const inCount = active.filter((r) => r.reg.fields.Status === 'In').length;
  const pending = active.filter((r) => r.reg.fields.Status !== 'In' && !r.reg.fields['Deposit Paid']).length;
  const collected = active.reduce((a, r) => a + (r.reg.fields['Amount Paid'] || 0), 0);
  const total = active.reduce((a, r) => a + (r.reg.fields.Price || 0), 0);
  const apps = await byIds('Staff Applications', season.fields['Staff Applications'] || []);
  const toReview = apps.filter((a) => ['Submitted', 'Under review'].includes(a.fields.Status));
  const staff = await byIds('Staff', toReview.flatMap((a) => a.fields['Staff Member'] || []));
  const colors = ['var(--navy)', 'var(--orange)', 'var(--pink)'];

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
        <div><h1 className="page-title" style={{ fontSize: 40 }}>Hi Chani</h1><p className="muted" style={{ margin: '4px 0 0' }}>{season.fields.Season} · camp starts {fmtDate(season.fields['TT Start'], { month: 'long', day: 'numeric' })} · registration {season.fields['Registration Open'] ? 'open' : 'closed'}</p></div>
        <div style={{ display: 'flex', gap: 10 }}><Link href="/admin/announcements" className="btn btn-ghost">New announcement</Link><Link href="/admin/schedule" className="btn btn-pink">Edit schedule</Link></div>
      </div>

      <div className="kpis">
        <div className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Applications</span><b>{active.length}</b></div>
        <div className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>In (deposit paid)</span><b>{inCount}</b><span style={{ fontSize: 13, color: '#7A5600', fontWeight: 700 }}>{pending} deposits pending</span></div>
        <div className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Collected</span><b>{collected.toLocaleString()}</b><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>of {nis(total)}</span></div>
        <div className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>Staff applications</span><b>{apps.length}</b><span style={{ fontSize: 13, color: 'var(--pink-dark)', fontWeight: 700 }}>{toReview.length} to review</span></div>
      </div>

      <section className="card">
        <h2>Bunks</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 18 }}>
          {byGrade.map((g, i) => (
            <div key={g.grade} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>{shortGrade(g.grade)} grade</span><span>{g.count} / {cap}</span></div>
              <div className="bar"><span style={{ width: `${Math.min(100, (g.count / cap) * 100)}%`, background: g.count > cap ? 'var(--orange)' : colors[i] }} /></div>
              <span className="muted" style={{ fontSize: 13 }}>{g.in} in · {g.count - g.in} waiting on deposit{g.count > cap ? ` · ${g.count - cap} over${g.count - cap >= 10 ? ' — time to open a new group' : ''}` : ''}</span>
            </div>
          ))}
        </div>
      </section>

      <div className="row">
        <section className="card main-col" style={{ gap: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><h2>Latest registrations</h2><Link href="/admin/registrations" style={{ fontWeight: 700, fontSize: 14 }}>View all</Link></div>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>CAMPER</th><th>GRADE</th><th>STATUS</th><th></th></tr></thead>
            <tbody>{active.slice(0, 8).map(({ reg, camper, bunk }) => (
              <tr key={reg.id}>
                <td style={{ fontWeight: 700 }}>{camper?.fields['Camper Name']}</td><td>{shortGrade(reg.fields.Grade)}</td><td>{statusPill(reg.fields.Status, reg.fields['Deposit Paid'])}</td>
                <td style={{ textAlign: 'right' }}>{reg.fields.Status === 'In' ? <span className="muted">{bunk?.fields['Bunk Name'] || 'No bunk yet'}</span> : (
                  <form action={recordPayment}><input type="hidden" name="reg" value={reg.id} /><input type="hidden" name="type" value="Deposit" /><input type="hidden" name="method" value="Cash" /><button className="btn btn-ghost btn-sm">Mark cash deposit</button></form>
                )}</td>
              </tr>
            ))}</tbody>
          </table></div>
          {active.length === 0 && <p className="muted">No registrations yet.</p>}
        </section>
        <section className="card side-col" style={{ gap: 12 }}>
          <h2 style={{ margin: 0 }}>Staff to review</h2>
          {toReview.length === 0 && <p className="muted" style={{ margin: 0 }}>All caught up.</p>}
          {toReview.map((a) => {
            const st = staff.find((x) => (a.fields['Staff Member'] || []).includes(x.id));
            return (
              <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, borderBottom: '1px solid #EEF0F7', paddingBottom: 10 }}>
                <div><strong>{st?.fields['Full Name']}</strong><p className="muted" style={{ margin: '2px 0 0', fontSize: 13 }}>{a.fields.Position}</p></div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <form action={staffDecision}><input type="hidden" name="app" value={a.id} /><input type="hidden" name="status" value="Accepted" /><button className="btn btn-navy btn-sm">Accept</button></form>
                  <form action={staffDecision}><input type="hidden" name="app" value={a.id} /><input type="hidden" name="status" value="Declined" /><button className="btn btn-ghost btn-sm">Decline</button></form>
                </div>
              </div>
            );
          })}
          <Link href="/admin/staff" style={{ fontWeight: 700, fontSize: 14 }}>All staff →</Link>
        </section>
      </div>
    </>
  );
}
