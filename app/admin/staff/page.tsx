import Link from 'next/link';
import Avatar from '@/components/Avatar';
import PrintButton from '@/components/PrintButton';
import { seasonStaff, STAFF_ROLES } from '@/lib/admin';
import { staffPhoto } from '@/lib/photos';

// Used during camp: the accepted team as profile cards; prints as a phone list.
export default async function Staff() {
  const st = await seasonStaff();
  if (!st) return <h1 className="page-title">No active season</h1>;
  const { accepted, season, toReview } = st;
  const plural = (r: string) => (r === 'Media' ? 'Media' : `${r}s`);
  return (
    <>
      <div className="ahead">
        <div><span className="script">During camp</span><h1>Staff</h1><p>Your {season.fields.Season} team. Click anyone for her full profile, photo and application.{toReview.length ? <> {toReview.length} still to review in <Link href="/admin/staff/applications" style={{ fontWeight: 700 }}>Staff applications</Link>.</> : null}</p></div>
        <div className="acts no-print"><PrintButton label="Print staff list" /></div>
      </div>

      <div className="no-print" style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
        {STAFF_ROLES.map((role) => {
          const list = accepted.filter((r) => r.app.fields.Position === role);
          if (!list.length) return null;
          return (
            <section key={role} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ margin: 0 }}>{plural(role)} <span className="muted" style={{ fontSize: 16 }}>· {list.length}</span></h2>
              <div className="staff-grid">
                {list.map(({ app, person, bunk }) => (
                  <Link key={app.id} href={`/admin/staff/${person?.id}`} className="scard">
                    <Avatar name={person?.fields['Full Name']} photo={staffPhoto(person?.fields, 220)} size={92} />
                    <h3>{person?.fields['Full Name']}</h3>
                    <span className="role">{bunk ? `${bunk.fields['Bunk Name']}` : role}</span>
                    <p>{person?.fields['Bio for Parents'] || 'No bio yet. Add one so parents get to know her.'}</p>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>{(person?.fields['Good At'] || []).map((g: string) => <span key={g} className="chip pink">{g}</span>)}</div>
                    <span className="meta">{person?.fields.Phone || ''}</span>
                    {app.fields['Available All Dates'] === 'No' && <span className="pill pill-yellow" style={{ fontSize: 12 }}>Away: {app.fields['Dates Away'] || 'some days'}</span>}
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
        {accepted.length === 0 && <p className="card muted">No accepted staff yet. Review them in <Link href="/admin/staff/applications">Staff applications</Link>.</p>}
      </div>

      <section className="card print-only" style={{ padding: 0 }}>
        <div style={{ padding: '12px 16px 0' }}><b>Totally Teens · {season.fields.Season} · Staff list</b></div>
        <table className="tbl">
          <thead><tr><th>#</th><th>NAME</th><th>ROLE</th><th>BUNK</th><th>PHONE</th><th>EMAIL</th><th>SIZES</th><th>AWAY</th></tr></thead>
          <tbody>{accepted.map(({ app, person, bunk }, i) => (
            <tr key={app.id}><td>{i + 1}</td><td><b>{person?.fields['Full Name']}</b></td><td>{app.fields.Position}</td><td>{bunk?.fields['Bunk Name'] || '—'}</td><td>{person?.fields.Phone}</td><td>{person?.fields['Login Email']}</td>
              <td>T {person?.fields['T-shirt Size'] || '—'} · S {person?.fields['Sweatshirt Size'] || '—'}</td><td>{app.fields['Available All Dates'] === 'No' ? app.fields['Dates Away'] || 'Some days' : '—'}</td></tr>
          ))}</tbody>
        </table>
      </section>
    </>
  );
}
