import Link from 'next/link';
import PrintButton from '@/components/PrintButton';
import Avatar from '@/components/Avatar';
import { seasonRegistrations, seasonStaff, medical } from '@/lib/admin';
import { shortGrade } from '@/lib/data';
import { nis } from '@/lib/format';
import { staffPhoto } from '@/lib/photos';

// Used during camp: girls who are in, by bunk, with what counselors need. Prints one bunk per page.
export default async function Campers({ searchParams }: { searchParams: Promise<{ bunk?: string }> }) {
  const sp = await searchParams;
  const data = await seasonRegistrations();
  if (!data) return <h1 className="page-title">No active season</h1>;
  const { season, rows, bunks } = data;
  const st = (await seasonStaff())!;
  const inRows = rows.filter((r) => r.reg.fields.Status === 'In');
  const sorted = [...bunks].sort((a, b) => String(a.fields['Bunk Name']).localeCompare(String(b.fields['Bunk Name'])));
  const groups = [...sorted.map((b) => ({ id: b.id, name: b.fields['Bunk Name'] as string, staff: st.accepted.filter((r) => r.bunk?.id === b.id), rows: inRows.filter((r) => r.bunk?.id === b.id) })),
    { id: 'none', name: 'Not in a bunk yet', staff: [], rows: inRows.filter((r) => !r.bunk) }]
    .filter((g) => (g.id !== 'none' || g.rows.length) && (!sp.bunk || g.id === sp.bunk));
  const tel = (p?: string) => (p ? <a href={`tel:${String(p).replace(/[^\d+]/g, '')}`} style={{ whiteSpace: 'nowrap' }}>{p}</a> : <span className="muted">—</span>);
  const withMed = inRows.filter((r) => medical(r.camper?.fields['Allergies / Medical Info'])).length;

  return (
    <>
      <div className="ahead">
        <div><span className="script">During camp</span><h1>Campers</h1><p>{inRows.length} girls are in for {season.fields.Season} · {withMed} with medical notes. Girls still waiting on a deposit are under <Link href="/admin/registrations?status=pending" style={{ fontWeight: 700 }}>Applications</Link>.</p></div>
        <div className="acts no-print"><PrintButton label={sp.bunk ? 'Print this bunk' : 'Print all bunks'} /></div>
      </div>
      <div className="tabs no-print" style={{ alignSelf: 'flex-start' }}>
        <a href="?" className={!sp.bunk ? 'on' : ''}>All bunks</a>
        {sorted.map((b) => <a key={b.id} href={`?bunk=${b.id}`} className={sp.bunk === b.id ? 'on' : ''}>{b.fields['Bunk Name']} <span className="muted">{inRows.filter((r) => r.bunk?.id === b.id).length}</span></a>)}
      </div>

      {groups.map((g, gi) => (
        <section key={g.id} className={`card${gi ? ' print-break' : ''}`} style={{ padding: 0 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '18px 22px 4px', gap: 14, flexWrap: 'wrap' }}>
            <div><span className="print-only" style={{ fontSize: 12, color: '#666' }}>Totally Teens · {season.fields.Season}</span>
              <h2 style={{ margin: 0 }}>{g.id !== 'none' ? <Link href={`/bunk/${g.id}`} className="tlink" title="Open the bunk page parents see">{g.name}</Link> : g.name} <span className="muted" style={{ fontSize: 16 }}>· {g.rows.length} {g.rows.length === 1 ? 'girl' : 'girls'}</span></h2></div>
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
              {g.staff.map(({ person }) => <span key={person?.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}><span className="no-print"><Avatar name={person?.fields['Full Name']} photo={staffPhoto(person?.fields, 80)} size={34} /></span><span><Link className="namelink" href={`/admin/staff/${person?.id}`}>{person?.fields['Full Name']}</Link><br />{tel(person?.fields.Phone)}</span></span>)}
              {g.id !== 'none' && !g.staff.length && <span className="muted" style={{ fontSize: 13 }}>No counselors yet</span>}
            </div>
          </div>
          <div className="tbl-wrap"><table className="tbl">
            <thead><tr><th>#</th><th>CAMPER</th><th>GRADE</th><th>MOTHER</th><th>FATHER</th><th>EMERGENCY</th><th>MEDICAL</th><th>KUPAH</th><th>SIZES</th><th className="no-print">OWES</th></tr></thead>
            <tbody>{g.rows.sort((a, b) => String(a.camper?.fields['Camper Name']).localeCompare(String(b.camper?.fields['Camper Name']))).map(({ reg, camper, family }, i) => {
              const med = medical(camper?.fields['Allergies / Medical Info']);
              const c = camper?.fields || {};
              return (
                <tr key={reg.id}>
                  <td className="muted">{i + 1}</td>
                  <td><Link className="namelink" href={`/admin/camper/${reg.id}`}>{c['Camper Name']}</Link></td>
                  <td>{shortGrade(reg.fields.Grade)}</td>
                  <td>{tel(family?.fields['Mother Phone'])}</td>
                  <td>{tel(family?.fields['Father Phone'])}</td>
                  <td style={{ fontSize: 13 }}>{c['Emergency Contact Name and Relationship'] || <span className="muted">—</span>}<div>{tel(c['Emergency Contact Phone'])}</div></td>
                  <td>{med ? <span className="pill pill-red" style={{ whiteSpace: 'normal' }}>{med}</span> : <span className="muted">None</span>}</td>
                  <td style={{ fontSize: 13 }}>{c['Kupat Cholim'] || <span className="muted">—</span>}</td>
                  <td style={{ fontSize: 13, whiteSpace: 'nowrap' }}>T {c['T-shirt Size'] || '—'} · S {c['Sweatshirt Size'] || '—'}</td>
                  <td className="no-print" style={{ fontWeight: 700, color: (reg.fields.Balance || 0) > 0 ? '#A1201A' : '#17663D', whiteSpace: 'nowrap' }}>{(reg.fields.Balance || 0) > 0 ? nis(reg.fields.Balance) : 'Paid'}</td>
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
