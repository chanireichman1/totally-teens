import Link from 'next/link';
import { redirect } from 'next/navigation';
import PortalHeader from '@/components/PortalHeader';
import PhotoUploader from '@/components/PhotoUploader';
import { ApplyForm, BunkUpdateForm } from './StaffForms';
import { getActiveSeason, getViewer, byIds, announcementsFor, scheduleFor } from '@/lib/data';
import { dayLabel, fmtDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function StaffPage() {
  const v = await getViewer();
  if (!v) redirect('/sign-in');
  const season = await getActiveSeason();
  const header = <PortalHeader badge="STAFF" items={v.isDirector ? [{ href: '/admin', label: 'Director' }] : []} />;
  if (!season) return <div className="page">{header}<div className="page-body"><h1 className="page-title">Staff applications open soon</h1></div></div>;

  const app = v.application;
  // Not applied yet → application form
  if (!app && !v.isDirector) {
    return (
      <div className="page">{header}
        <div className="page-body" style={{ maxWidth: 900 }}>
          <div><p className="script" style={{ margin: 0, fontSize: 28, color: 'var(--pink)' }}>join the team</p><h1 className="page-title">Apply for {season.fields.Season} staff</h1></div>
          <ApplyForm email={v.email} />
        </div>
      </div>
    );
  }
  const status = app?.fields.Status as string | undefined;
  if (!v.isActiveStaff) {
    const steps = ['Submitted', 'Under review', 'Accepted'];
    const idx = status === 'Declined' ? -1 : steps.indexOf(status || 'Submitted');
    return (
      <div className="page">{header}
        <div className="page-body" style={{ maxWidth: 900 }}>
          <h1 className="page-title">Your application</h1>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {status === 'Declined' ? <p style={{ margin: 0, fontSize: 17 }}>Thank you so much for applying. We aren&apos;t able to offer you a spot this summer.</p> : (
              <ol className="steps">{steps.map((s, i) => <li key={s} className={i < idx ? 'done' : i === idx ? 'now' : 'todo'}>{s}{i < idx ? ' ✓' : ''}</li>)}</ol>
            )}
            <p className="muted" style={{ margin: 0 }}>Submitted {fmtDate(app?.fields['Submitted At']?.slice(0, 10))} · Position: {app?.fields.Position}</p>
          </div>
        </div>
      </div>
    );
  }

  // Accepted staff portal
  const position = app?.fields.Position as string | undefined;
  const seesAll = v.isDirector || position === 'Head Counselor' || position === 'Media';
  const seasonBunks = await byIds('Bunks', season.fields.Bunks || []);
  const mine = seasonBunks.filter((b) => seesAll || (b.fields.Counselors || []).includes(v.staff?.id) || (app?.fields['Assigned Bunk'] || []).includes(b.id));
  const myBunks = seesAll ? seasonBunks.filter((b) => (b.fields.Counselors || []).includes(v.staff?.id) || (app?.fields['Assigned Bunk'] || []).includes(b.id)) : mine;
  const regs = (await byIds('Registrations', myBunks.flatMap((b) => b.fields.Registrations || []))).filter((r) => r.fields.Status === 'In');
  const [campers, families, team, updates, schedule] = await Promise.all([
    byIds('Campers', regs.flatMap((r) => r.fields.Camper || [])),
    byIds('Families', regs.flatMap((r) => r.fields.Family || [])),
    byIds('Staff', [...new Set(myBunks.flatMap((b) => b.fields.Counselors || []))]),
    announcementsFor(season, { staff: true, bunkIds: mine.map((b) => b.id) }),
    scheduleFor(season),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const next = schedule.filter((s) => String(s.fields.Date) >= today).slice(0, 5);
  const albums = (await byIds('Albums', season.fields.Albums || [])).map((a) => ({ id: a.id, name: a.fields.Album as string }));
  const canUpload = seesAll || position === 'Media';

  return (
    <div className="page">{header}
      <div className="page-body">
        <div><p className="script" style={{ margin: 0, fontSize: 28, color: 'var(--pink)' }}>welcome to staff!</p><h1 className="page-title">Hi {v.staff?.fields['Full Name']?.split(' ')[0] || v.name}</h1>
          <p style={{ margin: '4px 0 0', color: 'var(--ink2)' }}>{position || 'Director'} · {myBunks.map((b) => b.fields['Bunk Name']).join(', ') || 'No bunk assigned yet'} · {season.fields.Season}</p></div>
        <div className="row">
          <div className="main-col">
            {next[0] && (
              <section style={{ background: 'var(--navy)', color: '#fff', borderRadius: 22, padding: '28px 32px', display: 'flex', gap: 28, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ flex: '1 1 240px' }}><p className="eyebrow" style={{ color: 'var(--yellow)', margin: 0 }}>{next[0].fields.Date === today ? 'Today' : 'Next'} · {dayLabel(next[0].fields.Date)} · {next[0].fields.Start}{next[0].fields.End ? ` – ${next[0].fields.End}` : ''}</p><h2 className="display" style={{ fontSize: 36, marginTop: 4 }}>{next[0].fields.Activity}</h2></div>
                <p style={{ flex: '1 1 300px', margin: 0, lineHeight: 1.6, color: '#E4E7F5', whiteSpace: 'pre-line' }}>{next[0].fields['Staff Notes'] || next[0].fields['Notes for Parents'] || ''}</p>
              </section>
            )}
            {myBunks.map((b) => {
              const bRegs = regs.filter((r) => (b.fields.Registrations || []).includes(r.id));
              return (
                <section key={b.id} className="card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 8, gap: 12, flexWrap: 'wrap' }}>
                    <h2 style={{ margin: 0 }}>{b.fields['Bunk Name']} · campers</h2>
                    <span className="muted">{bRegs.length} girls · <Link href={`/bunk/${b.id}`}>Bunk page</Link></span>
                  </div>
                  <div className="tbl-wrap"><table className="tbl">
                    <thead><tr><th>NAME</th><th>MOTHER</th><th>FATHER</th><th>MEDICAL</th></tr></thead>
                    <tbody>{bRegs.map((r) => {
                      const c = campers.find((x) => (r.fields.Camper || []).includes(x.id));
                      const f = families.find((x) => (r.fields.Family || []).includes(x.id));
                      const med = String(c?.fields['Allergies / Medical Info'] || '').trim();
                      const hasMed = med && !/^(none|no|n\/a|bh none|none bh|none\.?)$/i.test(med);
                      return (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 700 }}>{c?.fields['Camper Name']}</td>
                          <td>{f?.fields['Mother Phone'] ? <a href={`tel:${String(f.fields['Mother Phone']).replace(/[^\d+]/g, '')}`}>{f.fields['Mother Phone']}</a> : '—'}</td>
                          <td>{f?.fields['Father Phone'] ? <a href={`tel:${String(f.fields['Father Phone']).replace(/[^\d+]/g, '')}`}>{f.fields['Father Phone']}</a> : '—'}</td>
                          <td>{hasMed ? <span className="pill pill-red" title={med}>{med.length > 40 ? med.slice(0, 40) + '…' : med}</span> : <span className="muted">None</span>}</td>
                        </tr>
                      );
                    })}</tbody>
                  </table></div>
                </section>
              );
            })}
            <section className="card">
              <h2>Staff announcements</h2>
              {updates.length === 0 && <p className="muted">Nothing yet.</p>}
              {updates.slice(0, 6).map((a) => (
                <article key={a.id} style={{ borderBottom: '1px solid #EEF0F7', padding: '10px 0' }}><span className="eyebrow">{fmtDate(a.fields['Post At'] || a.createdTime.slice(0, 10))}</span><p style={{ margin: '4px 0', fontWeight: 700 }}>{a.fields.Title}</p><p style={{ margin: 0, fontSize: 14, color: 'var(--ink2)', whiteSpace: 'pre-line' }}>{a.fields.Message}</p></article>
              ))}
            </section>
          </div>
          <div className="side-col">
            <section className="card"><h2>My team</h2>{team.map((t) => <p key={t.id} style={{ margin: '0 0 6px' }}>{t.fields['Full Name']} {t.fields.Phone ? <a href={`tel:${String(t.fields.Phone).replace(/[^\d+]/g, '')}`} className="muted">· {t.fields.Phone}</a> : null}</p>)}<p style={{ margin: 0 }}>Chani · director · 054-843-0486</p></section>
            {mine.length > 0 && <section className="card"><h2>Post a bunk update</h2><BunkUpdateForm bunks={mine.map((b) => ({ id: b.id, name: b.fields['Bunk Name'] }))} /></section>}
            {canUpload && <section className="card"><h2>Upload photos</h2><PhotoUploader albums={albums} /></section>}
            <section className="card"><h2>Coming up</h2>{next.map((s) => <p key={s.id} style={{ margin: '0 0 8px', fontSize: 14 }}><b>{dayLabel(s.fields.Date)}</b> · {s.fields.Activity}</p>)}{!next.length && <p className="muted">Schedule coming soon.</p>}</section>
          </div>
        </div>
      </div>
    </div>
  );
}
