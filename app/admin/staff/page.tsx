import { getActiveSeason, byIds } from '@/lib/data';
import { staffDecision, updateStaffProfile } from '../actions';

export default async function Staff({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const sp = await searchParams;
  const view = sp.view || 'current';
  const season = await getActiveSeason();
  if (!season) return <h1 className="page-title">No active season</h1>;
  const [apps, bunks] = await Promise.all([byIds('Staff Applications', season.fields['Staff Applications'] || []), byIds('Bunks', season.fields.Bunks || [])]);
  const people = await byIds('Staff', apps.flatMap((a) => a.fields['Staff Member'] || []));
  const order = ['Submitted', 'Under review', 'Accepted', 'Declined'];
  apps.sort((a, b) => order.indexOf(a.fields.Status) - order.indexOf(b.fields.Status));
  const sel = { padding: 6, borderRadius: 8, border: '1px solid var(--field)' } as const;
  const pending = apps.filter((a) => ['Submitted', 'Under review'].includes(a.fields.Status)).length;
  const tabs = (
    <div className="tabs">
      <a href="?view=current" className={view === 'current' ? 'on' : ''}>Current staff</a>
      <a href="?view=apps" className={view === 'apps' ? 'on' : ''}>All applications{pending ? ` (${pending} new)` : ''}</a>
    </div>
  );
  if (view === 'current') {
    const ROLES = ['Head Counselor', 'Counselor', 'Media', 'Assistant'];
    const accepted = apps.filter((a) => a.fields.Status === 'Accepted').sort((a, b) => ROLES.indexOf(a.fields.Position) - ROLES.indexOf(b.fields.Position) || String((a.fields['Assigned Bunk'] || [])[0] || '').localeCompare(String((b.fields['Assigned Bunk'] || [])[0] || '')));
    return (
      <>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}><h1 className="page-title" style={{ fontSize: 40 }}>Staff</h1>{tabs}</div>
        <div className="kpis">{ROLES.map((r) => <div key={r} className="kpi"><span className="muted" style={{ fontSize: 13, fontWeight: 700 }}>{r === 'Media' ? 'Media' : `${r}s`}</span><b>{accepted.filter((a) => a.fields.Position === r).length}</b></div>)}</div>
        <section className="card" style={{ padding: 0 }}>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>#</th><th>NAME</th><th>ROLE</th><th>BUNK</th><th>PHONE</th><th>EMAIL</th><th>SIZES</th><th>GOOD AT</th><th>AWAY</th></tr></thead>
            <tbody>{accepted.map((a, i) => {
              const p = people.find((x) => (a.fields['Staff Member'] || []).includes(x.id));
              const bunk = bunks.find((b) => (a.fields['Assigned Bunk'] || []).includes(b.id));
              return (
                <tr key={a.id}>
                  <td className="muted">{i + 1}</td>
                  <td style={{ fontWeight: 700 }}>{p?.fields['Full Name']}</td>
                  <td>{a.fields.Position}</td>
                  <td>{bunk?.fields['Bunk Name'] || <span className="muted">—</span>}</td>
                  <td>{p?.fields.Phone ? <a href={`tel:${String(p.fields.Phone).replace(/[^\d+]/g, '')}`}>{p.fields.Phone}</a> : '—'}</td>
                  <td style={{ fontSize: 13 }}>{p?.fields['Login Email']}</td>
                  <td>{[p?.fields['T-shirt Size'] && `T ${p.fields['T-shirt Size']}`, p?.fields['Sweatshirt Size'] && `S ${p.fields['Sweatshirt Size']}`].filter(Boolean).join(' · ') || <span className="muted">—</span>}</td>
                  <td style={{ fontSize: 13 }}>{(p?.fields['Good At'] || []).join(', ')}</td>
                  <td style={{ fontSize: 13 }}>{a.fields['Available All Dates'] === 'No' ? <span className="pill pill-yellow">{a.fields['Dates Away'] || 'Some days'}</span> : <span className="muted">—</span>}</td>
                </tr>
              );
            })}</tbody>
          </table></div>
          {accepted.length === 0 && <p className="muted" style={{ padding: 24 }}>No accepted staff yet. Review applications in the other tab.</p>}
        </section>
      </>
    );
  }

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}><h1 className="page-title" style={{ fontSize: 40 }}>Staff</h1>{tabs}</div>
      <div><p className="muted" style={{ margin: 0 }}>Accepting someone opens the staff portal for them. Assigning a bunk shows them to that bunk&apos;s parents.</p></div>
      {apps.length === 0 && <p className="card muted">No applications yet. Share the link: your-site/staff</p>}
      {apps.map((a) => {
        const p = people.find((x) => (a.fields['Staff Member'] || []).includes(x.id));
        const f = a.fields;
        return (
          <section key={a.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
              <div><h2 style={{ margin: 0 }}>{p?.fields['Full Name']}</h2><p className="muted" style={{ margin: '2px 0 0', fontSize: 14 }}>{p?.fields.Phone} · {p?.fields['Login Email']} · {(p?.fields['Good At'] || []).join(', ')}</p></div>
              <span className={`pill ${f.Status === 'Accepted' ? 'pill-green' : f.Status === 'Declined' ? 'pill-gray' : 'pill-yellow'}`}>{f.Status}</span>
            </div>
            <details><summary style={{ fontWeight: 700, cursor: 'pointer' }}>Application</summary>
              <div style={{ fontSize: 14, lineHeight: 1.7, marginTop: 8 }}>
                <p style={{ margin: 0 }}><b>Experience:</b> {f.Experience || '—'}</p>
                <p style={{ margin: 0 }}><b>Why:</b> {f['Why Totally Teens'] || '—'}</p>
                <p style={{ margin: 0 }}><b>References:</b> {f['Reference 1 Name and Phone'] || '—'} · {f['Reference 2 Name and Phone'] || '—'}</p>
                <p style={{ margin: 0 }}><b>All dates:</b> {f['Available All Dates'] || '—'} {f['Dates Away'] ? `· away ${f['Dates Away']}` : ''}</p>
              </div>
            </details>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
              <form action={staffDecision} style={{ display: 'flex', gap: 6 }}>
                <input type="hidden" name="app" value={a.id} />
                <button className="btn btn-navy btn-sm" name="status" value="Accepted">Accept</button>
                <button className="btn btn-ghost btn-sm" name="status" value="Under review">Under review</button>
                <button className="btn btn-ghost btn-sm" name="status" value="Declined">Decline</button>
              </form>
              <form action={staffDecision} style={{ display: 'flex', gap: 6 }}>
                <input type="hidden" name="app" value={a.id} />
                <select name="position" defaultValue={f.Position} style={sel}><option>Counselor</option><option>Head Counselor</option><option>Media</option><option>Assistant</option></select>
                <select name="bunk" defaultValue={(f['Assigned Bunk'] || [])[0] || ''} style={sel}><option value="">No bunk</option>{bunks.map((b) => <option key={b.id} value={b.id}>{b.fields['Bunk Name']}</option>)}</select>
                <button className="btn btn-ghost btn-sm">Save role</button>
              </form>
            </div>
            {f.Status === 'Accepted' && p && (
              <form action={updateStaffProfile} className="fgrid" style={{ borderTop: '1px solid #EEF0F7', paddingTop: 14 }}>
                <input type="hidden" name="staff" value={p.id} />
                <label className="f span2">Bio parents see<input name="bio" defaultValue={p.fields['Bio for Parents'] || ''} placeholder="Loves drama, baking and big ideas." /></label>
                <label className="f">Phone parents see<input name="phone" defaultValue={p.fields.Phone || ''} /></label>
                <label className="f">Photo link (optional)<input name="photo" defaultValue={p.fields['Photo URL'] || ''} /></label>
                <button className="btn btn-ghost btn-sm" style={{ justifySelf: 'start' }}>Save profile</button>
              </form>
            )}
          </section>
        );
      })}
    </>
  );
}
