import AutoSelect from '@/components/AutoSelect';
import { seasonRegistrations } from '@/lib/admin';
import { GRADES, shortGrade, byIds } from '@/lib/data';
import { statusPill } from '@/components/StatusSteps';
import { recordPayment, setRegistration } from '../actions';
import { nis } from '@/lib/format';

export default async function Registrations({ searchParams }: { searchParams: Promise<{ grade?: string; status?: string; q?: string; view?: string }> }) {
  const sp = await searchParams;
  const data = await seasonRegistrations();
  if (!data) return <h1 className="page-title">No active season</h1>;
  const { season, rows, bunks } = data;
  const view = sp.view || 'current';
  const tabs = (
    <div className="tabs" style={{ alignSelf: 'flex-start' }}>
      <a href="?view=current" className={view === 'current' ? 'on' : ''}>Current campers</a>
      <a href="?view=all" className={view === 'all' ? 'on' : ''}>All applications</a>
    </div>
  );
  if (view === 'current') {
    const counselors = await byIds('Staff', bunks.flatMap((b) => b.fields.Counselors || []));
    const inRows = rows.filter((r) => r.reg.fields.Status === 'In');
    const groups = [...bunks.sort((a, b) => String(a.fields['Bunk Name']).localeCompare(String(b.fields['Bunk Name']))).map((b) => ({ id: b.id, name: b.fields['Bunk Name'] as string, staff: counselors.filter((c) => (b.fields.Counselors || []).includes(c.id)), rows: inRows.filter((r) => r.bunk?.id === b.id) })),
      { id: 'none', name: 'Not in a bunk yet', staff: [], rows: inRows.filter((r) => !r.bunk) }].filter((g) => g.id !== 'none' || g.rows.length);
    const tel = (p?: string) => (p ? <a href={`tel:${String(p).replace(/[^\d+]/g, '')}`}>{p}</a> : <span className="muted">—</span>);
    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h1 className="page-title" style={{ fontSize: 40 }}>Campers</h1>{tabs}
        </div>
        <p className="muted" style={{ margin: 0 }}>{inRows.length} girls are in for {season.fields.Season}. Girls whose deposit is still pending are under All applications.</p>
        {groups.map((g) => (
          <section key={g.id} className="card" style={{ padding: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '18px 22px 0', gap: 10, flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0 }}>{g.name} <span className="muted" style={{ fontSize: 16 }}>· {g.rows.length} {g.rows.length === 1 ? "girl" : "girls"}</span></h2>
              <span className="muted" style={{ fontSize: 14 }}>{g.staff.map((c) => `${c.fields['Full Name']} ${c.fields.Phone || ''}`).join(' · ') || (g.id === 'none' ? 'Set a bunk under All applications' : 'No counselors yet')}</span>
            </div>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>#</th><th>CAMPER</th><th>GRADE</th><th>SCHOOL</th><th>MOTHER</th><th>FATHER</th><th>MEDICAL</th><th>T-SHIRT</th><th>OWES</th></tr></thead>
              <tbody>{g.rows.sort((a, b) => String(a.camper?.fields['Camper Name']).localeCompare(String(b.camper?.fields['Camper Name']))).map(({ reg, camper, family }, i) => {
                const med = String(camper?.fields['Allergies / Medical Info'] || '').trim();
                const hasMed = med && !/^(none|no|n\/a|bh none|none bh|none\.?)$/i.test(med);
                return (
                  <tr key={reg.id}>
                    <td className="muted">{i + 1}</td>
                    <td style={{ fontWeight: 700 }}>{camper?.fields['Camper Name']}</td>
                    <td>{shortGrade(reg.fields.Grade)}</td>
                    <td>{camper?.fields.School || <span className="muted">—</span>}</td>
                    <td>{tel(family?.fields['Mother Phone'])}</td>
                    <td>{tel(family?.fields['Father Phone'])}</td>
                    <td>{hasMed ? <span className="pill pill-red" title={med}>{med.length > 30 ? med.slice(0, 30) + '…' : med}</span> : <span className="muted">None</span>}</td>
                    <td>{camper?.fields['T-shirt Size'] || <span className="muted">—</span>}</td>
                    <td style={{ fontWeight: 700, color: (reg.fields.Balance || 0) > 0 ? '#A1201A' : '#17663D', whiteSpace: 'nowrap' }}>{(reg.fields.Balance || 0) > 0 ? nis(reg.fields.Balance) : 'Paid'}</td>
                  </tr>
                );
              })}</tbody>
            </table></div>
            {g.rows.length === 0 && <p className="muted" style={{ padding: '0 22px 18px' }}>No girls in this bunk yet.</p>}
          </section>
        ))}
      </>
    );
  }
  const shown = rows.filter((r) =>
    (!sp.grade || r.reg.fields.Grade === sp.grade) &&
    (!sp.status || (sp.status === 'pending' ? r.reg.fields.Status === 'Application submitted' : r.reg.fields.Status === sp.status)) &&
    (!sp.q || `${r.camper?.fields['Camper Name']} ${r.family?.fields['Family Name']}`.toLowerCase().includes(sp.q.toLowerCase())));

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
        <h1 className="page-title" style={{ fontSize: 40 }}>Campers</h1>{tabs}
      </div>
      <form className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', padding: '18px 22px' }}>
 <input type="hidden" name="view" value="all" />
        <label className="f">Search<input name="q" defaultValue={sp.q} placeholder="Name or family" /></label>
        <label className="f">Grade<select name="grade" defaultValue={sp.grade || ''}><option value="">All grades</option>{GRADES.map((g) => <option key={g} value={g}>{shortGrade(g)}</option>)}</select></label>
        <label className="f">Status<select name="status" defaultValue={sp.status || ''}><option value="">All</option><option value="pending">Deposit pending</option><option value="In">In</option><option value="Cancelled">Cancelled</option></select></label>
        <button className="btn btn-navy btn-sm">Filter</button>
        <span className="muted" style={{ marginLeft: 'auto' }}>{shown.length} of {rows.length}</span>
      </form>

      <section className="card" style={{ padding: 0 }}>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>CAMPER</th><th>FAMILY</th><th>GRADE</th><th>STATUS</th><th>PAID / BALANCE</th><th>BUNK</th><th>PAYMENT</th></tr></thead>
          <tbody>{shown.map(({ reg, camper, family, bunk }) => {
            const f = reg.fields;
            return (
              <tr key={reg.id}>
                <td>
                  <details><summary style={{ fontWeight: 700, cursor: 'pointer' }}>{camper?.fields['Camper Name']}</summary>
                    <div style={{ fontSize: 13, lineHeight: 1.6, padding: '8px 0', maxWidth: 320 }}>
                      <div><b>School:</b> {camper?.fields.School || '—'}</div>
                      <div><b>Medical:</b> {camper?.fields['Allergies / Medical Info'] || '—'}</div>
                      <div><b>Kupah / doctor:</b> {camper?.fields['Kupat Cholim'] || '—'} · {camper?.fields['Doctor Name and Number'] || '—'}</div>
                      <div><b>T.Z.:</b> {camper?.fields['T.Z. Number'] || '—'}</div>
                      <div><b>Emergency:</b> {camper?.fields['Emergency Contact Name and Relationship'] || '—'} {camper?.fields['Emergency Contact Phone'] || ''}</div>
                      <div><b>Sizes:</b> T {camper?.fields['T-shirt Size'] || '—'} · S {camper?.fields['Sweatshirt Size'] || '—'}</div>
                      <div><b>{f['New or Returning']}</b> · submitted {String(f['Submitted At'] || reg.createdTime).slice(0, 10)}</div>
                      <form action={setRegistration} style={{ marginTop: 8, display: 'flex', gap: 6 }}><input type="hidden" name="reg" value={reg.id} /><input name="notes" defaultValue={f['Admin Notes'] || ''} placeholder="Notes" style={{ flex: 1, padding: 6, borderRadius: 8, border: '1px solid var(--field)' }} /><button className="btn btn-ghost btn-sm">Save</button></form>
                    </div>
                  </details>
                </td>
                <td>{family?.fields['Family Name']}<div className="muted" style={{ fontSize: 12 }}>{family?.fields['Mother Phone']}</div></td>
                <td>{shortGrade(f.Grade)}</td>
                <td>{statusPill(f.Status, f['Deposit Paid'])}</td>
                <td style={{ whiteSpace: 'nowrap' }}>{nis(f['Amount Paid'])}<div className="muted" style={{ fontSize: 12 }}>owes {nis(f.Balance)}</div></td>
                <td>
                  <form action={setRegistration} style={{ display: 'flex', gap: 6 }}>
                    <input type="hidden" name="reg" value={reg.id} />
                    <AutoSelect name="bunk" defaultValue={bunk?.id || ''} style={{ padding: 6, borderRadius: 8, border: '1px solid var(--field)' }} aria-label="Bunk">
                      <option value="">—</option>{bunks.map((b) => <option key={b.id} value={b.id}>{b.fields['Bunk Name']}</option>)}
                    </AutoSelect>
                  </form>
                </td>
                <td>
                  <form action={recordPayment} style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <input type="hidden" name="reg" value={reg.id} />
                    <select name="type" defaultValue={f['Deposit Paid'] ? 'Balance' : 'Deposit'} style={{ padding: 6, borderRadius: 8, border: '1px solid var(--field)' }}><option>Deposit</option><option>Balance</option></select>
                    <input name="amount" type="number" placeholder={f['Deposit Paid'] ? String(f.Balance || '') : String(season.fields['Deposit Per Girl'] || '')} style={{ width: 80, padding: 6, borderRadius: 8, border: '1px solid var(--field)' }} />
                    <select name="method" style={{ padding: 6, borderRadius: 8, border: '1px solid var(--field)' }}><option>Cash</option><option>Online</option><option>Bank transfer</option><option>Bit</option><option>Check</option></select>
                    <button className="btn btn-navy btn-sm">Record</button>
                  </form>
                </td>
              </tr>
            );
          })}</tbody>
        </table></div>
        {shown.length === 0 && <p className="muted" style={{ padding: 24 }}>No registrations match.</p>}
      </section>
    </>
  );
}
