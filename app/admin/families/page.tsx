import { seasonRegistrations } from '@/lib/admin';
import { list } from '@/lib/airtable';
import { shortGrade } from '@/lib/data';
import { statusPill } from '@/components/StatusSteps';
import { nis } from '@/lib/format';
import { saveFamilyNotes } from '../actions';

export default async function Families({ searchParams }: { searchParams: Promise<{ q?: string; all?: string }> }) {
  const sp = await searchParams;
  const data = await seasonRegistrations();
  if (!data) return <h1 className="page-title">No active season</h1>;
  const { season, rows } = data;
  const showAll = sp.all === '1';

  const seasonFamIds = new Set(rows.map((r) => r.family?.id).filter(Boolean) as string[]);
  const families = showAll
    ? await list('Families', { sort: [{ field: 'Family Name' }] })
    : rows.map((r) => r.family).filter((f, i, a) => f && a.findIndex((x) => x?.id === f.id) === i).map((f) => f!)
        .sort((a, b) => String(a.fields['Family Name']).localeCompare(String(b.fields['Family Name'])));

  const shown = families.filter((f) => !sp.q || `${f.fields['Family Name']} ${f.fields['Mother Name']} ${f.fields['Father Name']} ${f.fields['Login Email']}`.toLowerCase().includes(sp.q.toLowerCase()));

  return (
    <>
      <h1 className="page-title" style={{ fontSize: 40 }}>Families</h1>
      <form className="card" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end', padding: '18px 22px' }}>
        <label className="f">Search<input name="q" defaultValue={sp.q} placeholder="Family, parent or email" /></label>
        <label className="f">Show<select name="all" defaultValue={showAll ? '1' : ''}><option value="">{season.fields.Season} families</option><option value="1">All families (every year)</option></select></label>
        <button className="btn btn-navy btn-sm">Filter</button>
        <span className="muted" style={{ marginLeft: 'auto' }}>{shown.length} families</span>
      </form>

      <section className="card" style={{ padding: 0 }}>
        <div className="tbl-wrap"><table className="tbl">
          <thead><tr><th>FAMILY</th><th>PARENTS</th><th>DAUGHTERS THIS SEASON</th><th>PAID / OWES</th><th>NOTES</th></tr></thead>
          <tbody>{shown.map((fam) => {
            const f = fam.fields;
            const kids = rows.filter((r) => r.family?.id === fam.id);
            const live = kids.filter((k) => k.reg.fields.Status !== 'Cancelled');
            const paid = live.reduce((a, k) => a + (k.reg.fields['Amount Paid'] || 0), 0);
            const owes = live.reduce((a, k) => a + (k.reg.fields.Balance || 0), 0);
            return (
              <tr key={fam.id}>
                <td style={{ fontWeight: 700 }}>{f['Family Name']}<div className="muted" style={{ fontSize: 12, fontWeight: 400 }}>{f.Address || ''}</div><div className="muted" style={{ fontSize: 12, fontWeight: 400 }}>{f['Login Email'] || 'no login email'}</div></td>
                <td style={{ fontSize: 13, lineHeight: 1.6 }}>
                  {f['Mother Name'] && <div><b>{f['Mother Name']}</b> {f['Mother Phone'] && <a href={`tel:${f['Mother Phone']}`}>{f['Mother Phone']}</a>}</div>}
                  {f['Father Name'] && <div><b>{f['Father Name']}</b> {f['Father Phone'] && <a href={`tel:${f['Father Phone']}`}>{f['Father Phone']}</a>}</div>}
                  {f['Home Phone'] && <div className="muted">Home {f['Home Phone']}</div>}
                </td>
                <td style={{ fontSize: 13 }}>
                  {kids.length === 0 && <span className="muted">{seasonFamIds.has(fam.id) ? '' : 'Not registered'}</span>}
                  {kids.map((k) => <div key={k.reg.id} style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 4 }}><b>{k.camper?.fields['Camper Name']}</b><span className="muted">{shortGrade(k.reg.fields.Grade)}</span>{statusPill(k.reg.fields.Status, k.reg.fields['Deposit Paid'])}</div>)}
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>{live.length ? <>{nis(paid)}<div style={{ fontSize: 12, fontWeight: 700, color: owes > 0 ? '#A1201A' : '#17663D' }}>{owes > 0 ? `owes ${nis(owes)}` : 'paid in full'}</div></> : <span className="muted">—</span>}</td>
                <td>
                  <form action={saveFamilyNotes} style={{ display: 'flex', gap: 6 }}>
                    <input type="hidden" name="family" value={fam.id} />
                    <input name="notes" defaultValue={f.Notes || ''} placeholder="Notes" style={{ minWidth: 160, padding: 6, borderRadius: 8, border: '1px solid var(--field)' }} />
                    <button className="btn btn-ghost btn-sm">Save</button>
                  </form>
                </td>
              </tr>
            );
          })}</tbody>
        </table></div>
        {shown.length === 0 && <p className="muted" style={{ padding: 24 }}>No families match.</p>}
      </section>
    </>
  );
}
