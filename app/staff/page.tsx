import Link from 'next/link';
import { redirect } from 'next/navigation';
import PortalHeader from '@/components/PortalHeader';
import PhotoUploader from '@/components/PhotoUploader';
import { ApplyForm, BunkUpdateForm } from './StaffForms';
import { getActiveSeason, getViewer, byIds, list, announcementsFor, scheduleFor } from '@/lib/data';
import { dayLabel, fmtDate } from '@/lib/format';
import Avatar from '@/components/Avatar';
import { staffPhoto } from '@/lib/photos';

export const dynamic = 'force-dynamic';

export default async function StaffPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = 'today' } = await searchParams;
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
  const regsAll = (await byIds('Registrations', (seesAll ? mine : myBunks).flatMap((b) => b.fields.Registrations || []))).filter((r) => r.fields.Status === 'In');
  const [campersAll, familiesAll, team, updates, schedule] = await Promise.all([
    byIds('Campers', regsAll.flatMap((r) => r.fields.Camper || [])),
    byIds('Families', regsAll.flatMap((r) => r.fields.Family || [])),
    byIds('Staff', [...new Set(myBunks.flatMap((b) => b.fields.Counselors || []))]),
    announcementsFor(season, { staff: true, bunkIds: mine.map((b) => b.id) }),
    scheduleFor(season, undefined, { staff: true }),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const next = schedule.filter((x) => String(x.fields.Date) >= today);
  const albums = (await byIds('Albums', season.fields.Albums || [])).map((a) => ({ id: a.id, name: a.fields.Album as string }));
  const canUpload = seesAll || position === 'Media';
  // Whole staff directory for this season
  const accepted = (await byIds('Staff Applications', season.fields['Staff Applications'] || [])).filter((x) => x.fields.Status === 'Accepted');
  const [everyone, directors] = await Promise.all([byIds('Staff', accepted.flatMap((x) => x.fields['Staff Member'] || [])), list('Staff', { filterByFormula: '{Is Director}' })]);
  const ROLES = ['Head Counselor', 'Counselor', 'Media', 'Assistant'];
  const bunkName = (x: { fields: Record<string, any> }) => String(seasonBunks.find((b) => (x.fields['Assigned Bunk'] || []).includes(b.id))?.fields['Bunk Name'] || '~');
  accepted.sort((x, y) => ROLES.indexOf(x.fields.Position) - ROLES.indexOf(y.fields.Position) || bunkName(x).localeCompare(bunkName(y)));
  const tel = (p?: string) => (p ? <a href={`tel:${String(p).replace(/[^\d+]/g, '')}`}>{p}</a> : <span className="muted">—</span>);
  const days = [...new Set(schedule.map((x) => x.fields.Date as string).filter(Boolean))];

  return (
    <div className="page">{header}
      <div className="page-body">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, flexWrap: 'wrap' }}>
          <div><p className="script" style={{ margin: 0, fontSize: 28, color: 'var(--pink)' }}>welcome to staff!</p><h1 className="page-title">Hi {v.staff?.fields['Full Name']?.split(' ')[0] || v.name}</h1>
            <p style={{ margin: '4px 0 0', color: 'var(--ink2)' }}>{position || 'Director'} · {myBunks.map((b) => b.fields['Bunk Name']).join(', ') || 'No bunk assigned yet'} · {season.fields.Season}</p></div>
          <nav className="tabs" aria-label="Staff sections">
            {[['today', 'Today'], ['campers', 'Campers'], ['staff', 'Staff'], ['schedule', 'Schedule']].map(([k, l]) => <a key={k} href={`?tab=${k}`} className={tab === k ? 'on' : ''}>{l}</a>)}
          </nav>
        </div>
        <div className="row">
          <div className="main-col">
            {tab === 'today' && (() => {
              const day = days.find((d) => d >= today);
              const acts = day ? schedule.filter((x) => x.fields.Date === day) : [];
              const myRegs = regsAll.filter((r) => myBunks.some((b) => (b.fields.Registrations || []).includes(r.id)));
              const alerts = myRegs.map((r) => ({ r, c: campersAll.find((x) => (r.fields.Camper || []).includes(x.id)) }))
                .filter(({ c }) => { const m = String(c?.fields['Allergies / Medical Info'] || '').trim(); return m && !/^(none|no|n\/a|bh none|none bh|none\.?)$/i.test(m); });
              return (
                <>
                  <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                      <h2 style={{ margin: 0 }}>{day ? `${day === today ? 'Today' : 'Next camp day'} · ${dayLabel(day)}` : 'No camp days scheduled yet'}</h2>
                      <a href="?tab=schedule" style={{ fontWeight: 700, fontSize: 14 }}>Whole schedule →</a>
                    </div>
                    {acts.map((x) => (
                      <div key={x.id} className="daycard" style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: 14 }}>
                        <b style={{ color: 'var(--pink)' }}>{x.fields.Start}{x.fields.End ? `–${x.fields.End}` : ''}</b>
                        <div><b style={{ fontSize: 16 }}>{x.fields.Activity}</b> <span className="muted" style={{ fontSize: 13 }}>· {(x.fields.Who || []).length ? (x.fields.Who as string[]).join(', ') : 'Everyone'}</span>
                          {x.fields['Staff Notes'] && <p style={{ margin: '4px 0 0', fontSize: 14, whiteSpace: 'pre-line' }}><b>For staff:</b> {x.fields['Staff Notes']}</p>}
                          {x.fields['Notes for Parents'] && <p className="muted" style={{ margin: '4px 0 0', fontSize: 13, whiteSpace: 'pre-line' }}>Parents were told: {x.fields['Notes for Parents']}</p>}
                        </div>
                      </div>
                    ))}
                  </section>
                  <div className="row" style={{ gap: 20 }}>
                    <section className="card" style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <h2 style={{ margin: 0 }}>My bunk</h2>
                      {myBunks.length === 0 ? <p className="muted" style={{ margin: 0 }}>No bunk assigned yet.</p> : myBunks.map((b) => (
                        <p key={b.id} style={{ margin: 0 }}><b>{b.fields['Bunk Name']}</b> · {regsAll.filter((r) => (b.fields.Registrations || []).includes(r.id)).length} girls · <a href={`/bunk/${b.id}`}>bunk page</a></p>
                      ))}
                      {alerts.length > 0 && <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}><b style={{ fontSize: 13, color: '#A1201A' }}>MEDICAL — KEEP IN MIND</b>{alerts.map(({ r, c }) => <span key={r.id} style={{ fontSize: 14 }}><b>{c?.fields['Camper Name']}</b>: <span className="pill pill-red">{c?.fields['Allergies / Medical Info']}</span></span>)}</div>}
                    </section>
                    <section className="card" style={{ flex: '1 1 260px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                      <h2 style={{ margin: 0 }}>My team</h2>
                      {[...team, ...directors].map((t) => (
                        <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <Avatar name={t.fields['Full Name']} photo={staffPhoto(t.fields, 96)} size={40} />
                          <div><b>{t.fields['Full Name']}</b>{t.fields['Is Director'] ? <span className="muted"> · Director</span> : null}<br />{tel(t.fields.Phone)}</div>
                        </div>
                      ))}
                    </section>
                  </div>
                </>
              );
            })()}

            {tab === 'campers' && (
              <>
                {(seesAll ? mine : myBunks).length === 0 && <p className="card muted">You&apos;ll see your campers here once you have a bunk.</p>}
                {(seesAll ? mine : myBunks).map((b) => {
                  const bRegs = regsAll.filter((r) => (b.fields.Registrations || []).includes(r.id));
                  return (
                    <section key={b.id} className="card" style={{ padding: 0 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', padding: '18px 22px 0', gap: 12, flexWrap: 'wrap' }}>
                        <h2 style={{ margin: 0 }}>{b.fields['Bunk Name']} <span className="muted" style={{ fontSize: 16 }}>· {bRegs.length} girls</span></h2>
                        <Link href={`/bunk/${b.id}`} style={{ fontWeight: 700, fontSize: 14 }}>Bunk page →</Link>
                      </div>
                      <div className="tbl-wrap"><table className="tbl">
                        <thead><tr><th>#</th><th>NAME</th><th>MOTHER</th><th>FATHER</th><th>MEDICAL</th></tr></thead>
                        <tbody>{bRegs.map((r, i) => {
                          const c = campersAll.find((x) => (r.fields.Camper || []).includes(x.id));
                          const f = familiesAll.find((x) => (r.fields.Family || []).includes(x.id));
                          const med = String(c?.fields['Allergies / Medical Info'] || '').trim();
                          const hasMed = med && !/^(none|no|n\/a|bh none|none bh|none\.?)$/i.test(med);
                          return (
                            <tr key={r.id}>
                              <td className="muted">{i + 1}</td>
                              <td style={{ fontWeight: 700 }}>{c?.fields['Camper Name']}</td>
                              <td>{tel(f?.fields['Mother Phone'])}</td>
                              <td>{tel(f?.fields['Father Phone'])}</td>
                              <td>{hasMed ? <span className="pill pill-red" title={med}>{med.length > 40 ? med.slice(0, 40) + '…' : med}</span> : <span className="muted">None</span>}</td>
                            </tr>
                          );
                        })}</tbody>
                      </table></div>
                      {bRegs.length === 0 && <p className="muted" style={{ padding: '0 22px 18px', margin: 0 }}>No campers in this bunk yet.</p>}
                    </section>
                  );
                })}
                {mine.length > 0 && <section className="card"><h2>Post a bunk update for parents</h2><BunkUpdateForm bunks={mine.map((b) => ({ id: b.id, name: b.fields['Bunk Name'] }))} /></section>}
              </>
            )}

            {tab === 'staff' && (
              <>
                {myBunks.length > 0 && <section className="card"><h2>My team</h2>{team.map((t) => <p key={t.id} style={{ margin: '0 0 6px' }}><b>{t.fields['Full Name']}</b> · {tel(t.fields.Phone)}</p>)}</section>}
                <section className="card" style={{ padding: 0 }}>
                  <h2 style={{ margin: 0, padding: '18px 22px 0' }}>All staff</h2>
                  <div className="tbl-wrap"><table className="tbl">
                    <thead><tr><th>NAME</th><th>ROLE</th><th>BUNK</th><th>PHONE</th></tr></thead>
                    <tbody>
                      {directors.map((d) => <tr key={d.id}><td style={{ fontWeight: 700 }}>{d.fields['Full Name']}</td><td>Director</td><td className="muted">—</td><td>{tel(d.fields.Phone)}</td></tr>)}
                      {accepted.map((x) => {
                        const p = everyone.find((y) => (x.fields['Staff Member'] || []).includes(y.id));
                        const bunk = seasonBunks.find((b) => (x.fields['Assigned Bunk'] || []).includes(b.id));
                        return <tr key={x.id}><td style={{ fontWeight: 700 }}>{p?.fields['Full Name']}</td><td>{x.fields.Position}</td><td>{bunk?.fields['Bunk Name'] || <span className="muted">—</span>}</td><td>{tel(p?.fields.Phone)}</td></tr>;
                      })}
                    </tbody>
                  </table></div>
                </section>
                {canUpload && <section className="card"><h2>Upload photos</h2><PhotoUploader albums={albums} /></section>}
              </>
            )}

            {tab === 'schedule' && (
              <>
                {days.length === 0 && <p className="card muted">The schedule is coming soon.</p>}
                {days.map((d) => (
                  <section key={d} className="card" style={{ padding: '18px 22px', borderLeft: d === today ? '6px solid var(--yellow)' : undefined, opacity: d < today ? 0.6 : 1 }}>
                    <b style={{ fontSize: 16 }}>{d === today ? 'Today · ' : ''}{dayLabel(d)}</b>
                    {schedule.filter((x) => x.fields.Date === d).map((x) => (
                      <div key={x.id} style={{ display: 'grid', gridTemplateColumns: '110px 1fr', gap: 12, padding: '10px 0', borderBottom: '1px solid #EEF0F7' }}>
                        <span className="muted" style={{ fontSize: 14 }}>{x.fields.Start}{x.fields.End ? `–${x.fields.End}` : ''}</span>
                        <div><b>{x.fields.Activity}</b> <span className="muted" style={{ fontSize: 13 }}>· {(x.fields.Who || []).length ? (x.fields.Who as string[]).join(', ') : 'Everyone'}</span>
                          {x.fields['Staff Notes'] && <p style={{ margin: '4px 0 0', fontSize: 14, color: 'var(--ink2)', whiteSpace: 'pre-line' }}><b>Staff:</b> {x.fields['Staff Notes']}</p>}
                          {x.fields['Notes for Parents'] && <p className="muted" style={{ margin: '4px 0 0', fontSize: 13, whiteSpace: 'pre-line' }}>Parents were told: {x.fields['Notes for Parents']}</p>}
                        </div>
                      </div>
                    ))}
                  </section>
                ))}
              </>
            )}
          </div>

          <aside className="side-col" style={{ position: 'sticky', top: 20 }}>
            {next[0] && (
              <section style={{ background: 'var(--navy)', color: '#fff', borderRadius: 22, padding: '22px 24px' }}>
                <p className="eyebrow" style={{ color: 'var(--yellow)', margin: 0 }}>{next[0].fields.Date === today ? 'Today' : 'Next'} · {dayLabel(next[0].fields.Date)}</p>
                <h2 className="display" style={{ fontSize: 26, margin: '4px 0 0' }}>{next[0].fields.Activity}</h2>
                <p style={{ margin: '4px 0 0', color: '#C9CFE6', fontSize: 14 }}>{next[0].fields.Start}{next[0].fields.End ? ` – ${next[0].fields.End}` : ''}</p>
              </section>
            )}
            <section className="card" style={{ gap: 0 }}>
              <h2 style={{ margin: 0 }}>Announcements</h2>
              {updates.length === 0 && <p className="muted">Nothing yet.</p>}
              {updates.slice(0, 10).map((x) => (
                <article key={x.id} style={{ borderBottom: '1px solid #EEF0F7', padding: '12px 0' }}>
                  <span className="eyebrow">{(x.fields.Audience || []).includes('Staff') ? 'Staff' : 'Bunk'} · {fmtDate(x.fields['Post At'] || x.createdTime.slice(0, 10))}{x.fields.Pinned ? ' · Pinned' : ''}</span>
                  <p style={{ margin: '4px 0', fontWeight: 700 }}>{x.fields.Title}</p>
                  <p style={{ margin: 0, fontSize: 14, color: 'var(--ink2)', whiteSpace: 'pre-line' }}>{x.fields.Message}</p>
                </article>
              ))}
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
