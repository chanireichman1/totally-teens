import Link from 'next/link';
import AutoSelect from '@/components/AutoSelect';
import RecordPayment from '@/components/RecordPayment';
import PrintButton from '@/components/PrintButton';
import { seasonRegistrations, medical } from '@/lib/admin';
import { GRADES, shortGrade } from '@/lib/data';
import { statusPill } from '@/components/StatusSteps';
import { setRegistration } from '../actions';
import { nis, fmtDate } from '@/lib/format';

// Used during registration: every application, newest first, with payment and bunk actions.
export default async function Applications({ searchParams }: { searchParams: Promise<{ grade?: string; status?: string; q?: string }> }) {
  const sp = await searchParams;
  const data = await seasonRegistrations();
  if (!data) return <h1 className="page-title">No active season</h1>;
  const { season, rows, bunks } = data;
  const deposit = season.fields['Deposit Per Girl'] || 500;
  const q = (sp.q || '').toLowerCase().trim();
  const shown = rows.filter((r) =>
    (!sp.grade || r.reg.fields.Grade === sp.grade) &&
    (!sp.status ? r.reg.fields.Status !== 'Cancelled' : sp.status === 'pending' ? !r.reg.fields['Deposit Paid'] && r.reg.fields.Status !== 'Cancelled' : sp.status === 'all' ? true : r.reg.fields.Status === sp.status) &&
    (!q || `${r.camper?.fields['Camper Name']} ${r.family?.fields['Family Name']} ${r.family?.fields['Mother Phone']} ${r.family?.fields['Father Phone']}`.toLowerCase().includes(q)));
  const counts = { all: rows.filter((r) => r.reg.fields.Status !== 'Cancelled').length, pending: rows.filter((r) => !r.reg.fields['Deposit Paid'] && r.reg.fields.Status !== 'Cancelled').length, in: rows.filter((r) => r.reg.fields.Status === 'In').length, cancelled: rows.filter((r) => r.reg.fields.Status === 'Cancelled').length };
  const link = (status?: string) => `?${new URLSearchParams({ ...(sp.grade ? { grade: sp.grade } : {}), ...(q ? { q } : {}), ...(status ? { status } : {}) })}`;
  const statusTabs: [string | undefined, string, number][] = [[undefined, 'All', counts.all], ['pending', 'Deposit pending', counts.pending], ['In', 'In', counts.in], ['Cancelled', 'Cancelled', counts.cancelled]];

  return (
    <>
      <div className="ahead">
        <div><span className="script">During registration</span><h1>Applications</h1><p>Every girl who applied for {season.fields.Season}. Record deposits here; once she&apos;s in, she moves to <Link href="/admin/campers" style={{ fontWeight: 700 }}>Campers</Link>.</p></div>
        <div className="acts"><PrintButton /><Link href="/register" className="btn btn-pink btn-sm no-print">+ Add an application</Link></div>
      </div>
      <div className="print-only"><b>Totally Teens · {season.fields.Season} · Applications</b> · printed {new Date().toLocaleDateString('en-GB')}</div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div className="tabs">{statusTabs.map(([v, l, n]) => <a key={l} href={link(v)} className={(sp.status || undefined) === v ? 'on' : ''}>{l} <span className="muted">{n}</span></a>)}</div>
        <form className="filters" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {sp.status && <input type="hidden" name="status" value={sp.status} />}
          <input name="q" defaultValue={sp.q} placeholder="Name, family or phone" style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--field)', width: 220 }} />
          <select name="grade" defaultValue={sp.grade || ''} style={{ padding: '9px 12px', borderRadius: 10, border: '1px solid var(--field)' }}><option value="">All grades</option>{GRADES.map((g) => <option key={g} value={g}>{shortGrade(g)}</option>)}</select>
          <button className="btn btn-navy btn-sm">Filter</button>
          {(q || sp.grade) && <a href={link(sp.status)} className="muted" style={{ fontSize: 13 }}>Clear</a>}
        </form>
      </div>

      {shown.length === 0 && <p className="card muted">No applications match.</p>}
      {GRADES.filter((g) => !sp.grade || g === sp.grade).map((grade) => {
        const group = shown.filter((r) => r.reg.fields.Grade === grade);
        if (!group.length) return null;
        const inN = group.filter((r) => r.reg.fields.Status === 'In').length;
        const cap = season.fields['Bunk Capacity'] || 20;
        return (
          <section key={grade} className="card" style={{ padding: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px 4px', gap: 14, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0 }}>{shortGrade(grade)} grade <span className="muted" style={{ fontSize: 16 }}>· {group.length} {group.length === 1 ? 'application' : 'applications'}</span></h2>
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, fontWeight: 700 }}>{inN} in / {cap}<span className="bar" style={{ width: 120 }}><span style={{ width: `${Math.min(100, (inN / cap) * 100)}%`, background: 'var(--pink)' }} /></span></span>
            </div>
            <div className="tbl-wrap" style={{ overflow: 'visible' }}><table className="tbl">
              <thead><tr><th>#</th><th>CAMPER</th><th>PARENTS</th><th>APPLIED</th><th>STATUS</th><th>PAID</th><th>BUNK</th><th className="no-print"></th></tr></thead>
              <tbody>{group.map(({ reg, camper, family, bunk }, i) => {
                const f = reg.fields;
                const med = medical(camper?.fields['Allergies / Medical Info']);
                return (
                  <tr key={reg.id}>
                    <td className="muted">{i + 1}</td>
                    <td><Link className="namelink" href={`/admin/camper/${reg.id}`}>{camper?.fields['Camper Name']}</Link>
                      <div style={{ display: 'flex', gap: 4, marginTop: 3 }}>{f['New or Returning'] === 'Returning' ? <span className="chip pink">Returning</span> : <span className="chip">New</span>}{med && <span className="pill pill-red" style={{ fontSize: 11, padding: '2px 8px' }} title={med}>Medical</span>}</div></td>
                    <td style={{ fontSize: 13 }}><Link className="namelink" style={{ fontWeight: 600 }} href={`/admin/families?q=${encodeURIComponent(family?.fields['Family Name'] || '')}`}>{family?.fields['Family Name']}</Link><div className="muted">{family?.fields['Mother Phone'] || family?.fields['Father Phone']}</div></td>
                    <td className="muted" style={{ fontSize: 13, whiteSpace: 'nowrap' }}>{fmtDate(String(f['Submitted At'] || reg.createdTime).slice(0, 10))}</td>
                    <td>{statusPill(f.Status, f['Deposit Paid'])}</td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 13 }}><b>{nis(f['Amount Paid'])}</b><div className="muted">{(f.Balance || 0) > 0 ? `owes ${nis(f.Balance)}` : 'paid in full'}</div></td>
                    <td>
                      <span className="print-only">{bunk?.fields['Bunk Name'] || '—'}</span>
                      <form action={setRegistration} className="no-print"><input type="hidden" name="reg" value={reg.id} />
                        <AutoSelect name="bunk" defaultValue={bunk?.id || ''} style={{ padding: 6, borderRadius: 8, border: '1px solid var(--field)', maxWidth: 150 }} aria-label="Bunk">
                          <option value="">No bunk</option>{bunks.map((b) => <option key={b.id} value={b.id}>{b.fields['Bunk Name']}</option>)}
                        </AutoSelect>
                      </form>
                    </td>
                    <td className="no-print" style={{ textAlign: 'right' }}>{f.Status !== 'Cancelled' && <RecordPayment reg={reg} deposit={deposit} label={f['Deposit Paid'] ? undefined : 'Record deposit'} />}</td>
                  </tr>
                );
              })}</tbody>
            </table></div>
          </section>
        );
      })}
    </>
  );
}
