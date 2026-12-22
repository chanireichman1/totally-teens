import Link from 'next/link';
import { seasonRegistrations, seasonStaff, medical } from '@/lib/admin';
import { byIds, shortGrade } from '@/lib/data';
import { statusPill } from '@/components/StatusSteps';
import RecordPayment from '@/components/RecordPayment';
import Avatar from '@/components/Avatar';
import { staffDecision } from './actions';
import { nis, fmtDate } from '@/lib/format';
import { staffPhoto } from '@/lib/photos';

export default async function Overview() {
  const data = await seasonRegistrations();
  if (!data) return <h1 className="page-title">Create a season first → <Link href="/admin/seasons">Settings</Link></h1>;
  const { season, active, byGrade } = data;
  const st = (await seasonStaff())!;
  const sf = season.fields;
  const cap = sf['Bunk Capacity'] || 20;
  const deposit = sf['Deposit Per Girl'] || 500;
  const inRows = active.filter((r) => r.reg.fields.Status === 'In');
  const pending = active.filter((r) => !r.reg.fields['Deposit Paid']);
  const owing = inRows.filter((r) => (r.reg.fields.Balance || 0) > 0);
  const noBunk = inRows.filter((r) => !r.bunk);
  const missingHealth = inRows.filter((r) => !String(r.camper?.fields['Emergency Contact Phone'] || '').trim() || !String(r.camper?.fields['Kupat Cholim'] || '').trim());
  const collected = active.reduce((a, r) => a + (r.reg.fields['Amount Paid'] || 0), 0);
  const total = active.reduce((a, r) => a + (r.reg.fields.Price || 0), 0);
  const tasks = await byIds('Tasks', sf.Tasks || []);
  const today = new Date().toISOString().slice(0, 10);
  const soon = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);
  const openTasks = tasks.filter((t) => t.fields.Status !== 'Done');
  const dueSoon = openTasks.filter((t) => t.fields.Due && t.fields.Due <= soon);
  const days = Math.max(0, Math.ceil((new Date(sf['TT Start'] + 'T00:00:00').getTime() - Date.now()) / 864e5));
  const medCount = inRows.filter((r) => medical(r.camper?.fields['Allergies / Medical Info'])).length;
  const colors = ['var(--pink)', 'var(--navy)', 'var(--pink-brand)'];

  const todo: [string, number, string, string, string][] = [
    [`/admin/registrations?status=pending`, pending.length, '', 'Deposits to collect', `${pending.length} ${pending.length === 1 ? 'girl has' : 'girls have'} applied without a deposit yet`],
    ['/admin/staff/applications', st.toReview.length, 'b', 'Staff applications to review', 'Accept or decline so they can see their portal'],
    ['/admin/payments?show=owing', owing.length, 'y', 'Balances still owed', `${nis(owing.reduce((a, r) => a + (r.reg.fields.Balance || 0), 0))} outstanding from girls who are in`],
    ['/admin/campers', noBunk.length, 'y', 'Campers without a bunk', 'Assign them on the Applications list'],
    ['/admin/campers', missingHealth.length, 'b', 'Missing kupah or emergency phone', 'Ask the parents to fill it in on their family page'],
    ['/admin/tasks', dueSoon.length, 'g', 'Tasks due in the next 2 weeks', dueSoon.slice(0, 3).map((t) => t.fields.Task).join(' · ')],
  ];
  const shown = todo.filter((t) => t[1] > 0);

  return (
    <>
      <div className="ahead">
        <div><span className="script">{sf.Season}</span><h1>Hi Chani <span className="spark" aria-hidden="true">✦</span></h1>
          <p>{days > 0 ? <><b style={{ color: 'var(--pink)' }}>{days} days</b> to camp · </> : null}starts {fmtDate(sf['TT Start'], { weekday: 'long', month: 'long', day: 'numeric' })} · registration {sf['Registration Open'] ? 'open' : 'closed'}</p></div>
        <div className="acts"><Link href="/admin/announcements" className="btn btn-ghost">New announcement</Link><Link href="/admin/schedule" className="btn btn-pink">Plan the schedule</Link></div>
      </div>

      <div className="kpis">
        <Link href="/admin/registrations" className="kpi"><span className="lbl">Applications</span><b>{active.length}</b><span className="sub warn">{pending.length} waiting on deposit</span></Link>
        <Link href="/admin/campers" className="kpi pinkk"><span className="lbl">Girls who are in</span><b>{inRows.length}</b><span className="sub">{medCount} with medical notes</span></Link>
        <Link href="/admin/payments" className="kpi"><span className="lbl">Collected</span><b>{nis(collected)}</b><span className="sub ok">of {nis(total)} · {total ? Math.round((collected / total) * 100) : 0}%</span></Link>
        <Link href="/admin/staff" className="kpi"><span className="lbl">Staff</span><b>{st.accepted.length}</b><span className="sub pink">{st.toReview.length} to review</span></Link>
      </div>

      <div className="row">
        <section className="card main-col" style={{ gap: 4 }}>
          <h2 style={{ margin: '0 0 6px' }}>Needs you</h2>
          {shown.length === 0 ? <p className="muted">Nothing waiting. Everything is in control ✓</p> : (
            <div className="todo">{shown.map(([href, n, c, t, sub]) => (
              <Link key={t} href={href}><span className={`n ${c}`}>{n}</span><div><b>{t}</b><span>{sub}</span></div><span className="go">›</span></Link>
            ))}</div>
          )}
        </section>
        <section className="card side-col" style={{ gap: 16 }}>
          <h2 style={{ margin: 0 }}>Bunks</h2>
          {byGrade.map((g, i) => (
            <div key={g.grade} style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700 }}><span>{shortGrade(g.grade)} grade</span><span>{g.in} in <span className="muted" style={{ fontWeight: 600 }}>/ {cap}</span></span></div>
              <div className="bar"><span style={{ width: `${Math.min(100, (g.in / cap) * 100)}%`, background: g.in > cap ? 'var(--orange)' : colors[i] }} /></div>
              <span className="muted" style={{ fontSize: 12.5 }}>{g.count - g.in} more applied{g.in > cap ? ` · ${g.in - cap} over${g.in - cap >= 10 ? ' — time to open a new group' : ''}` : ''}</span>
            </div>
          ))}
        </section>
      </div>

      <div className="row">
        <section className="card main-col" style={{ gap: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><h2>Latest applications</h2><Link href="/admin/registrations" style={{ fontWeight: 700, fontSize: 14 }}>All applications →</Link></div>
          <div className="tbl-wrap" style={{ overflow: 'visible' }}><table className="tbl">
            <thead><tr><th>CAMPER</th><th>GRADE</th><th>APPLIED</th><th>STATUS</th><th></th></tr></thead>
            <tbody>{active.slice(0, 7).map(({ reg, camper }) => (
              <tr key={reg.id}>
                <td><Link className="namelink" href={`/admin/camper/${reg.id}`}>{camper?.fields['Camper Name']}</Link></td>
                <td>{shortGrade(reg.fields.Grade)}</td>
                <td className="muted">{fmtDate(String(reg.fields['Submitted At'] || reg.createdTime).slice(0, 10), { month: 'short', day: 'numeric' })}</td>
                <td>{statusPill(reg.fields.Status, reg.fields['Deposit Paid'])}</td>
                <td style={{ textAlign: 'right' }}><RecordPayment reg={reg} deposit={deposit} /></td>
              </tr>
            ))}</tbody>
          </table></div>
          {active.length === 0 && <p className="muted">No applications yet.</p>}
        </section>
        <section className="card side-col" style={{ gap: 12 }}>
          <h2 style={{ margin: 0 }}>Staff to review</h2>
          {st.toReview.length === 0 && <p className="muted" style={{ margin: 0 }}>All caught up.</p>}
          {st.toReview.map(({ app, person }) => (
            <div key={app.id} style={{ display: 'flex', alignItems: 'center', gap: 10, borderBottom: '1px solid #EEF0F7', paddingBottom: 10 }}>
              <Avatar name={person?.fields['Full Name']} photo={staffPhoto(person?.fields, 96)} size={42} />
              <div style={{ flex: 1, minWidth: 0 }}><Link className="namelink" href={`/admin/staff/${person?.id}`}>{person?.fields['Full Name']}</Link><p className="muted" style={{ margin: '2px 0 0', fontSize: 13 }}>{app.fields.Position}</p></div>
              <form action={staffDecision} style={{ display: 'flex', gap: 6 }}><input type="hidden" name="app" value={app.id} />
                <button className="btn btn-navy btn-sm" name="status" value="Accepted">Accept</button>
              </form>
            </div>
          ))}
          <Link href="/admin/staff/applications" style={{ fontWeight: 700, fontSize: 14 }}>All staff applications →</Link>
        </section>
      </div>
    </>
  );
}
