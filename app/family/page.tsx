import Link from 'next/link';
import { redirect } from 'next/navigation';
import PortalHeader from '@/components/PortalHeader';
import StatusSteps, { statusPill } from '@/components/StatusSteps';
import Gallery from '@/components/Gallery';
import { getActiveSeason, getViewer, familyRegistrations, announcementsFor, byIds, shortGrade, scheduleFor } from '@/lib/data';
import { albumsFor, photosOf } from '@/lib/albums';
import { nis, fmtDate, dayLabel } from '@/lib/format';

export const dynamic = 'force-dynamic';

const daysUntil = (d?: string) => (d ? Math.ceil((Date.parse(d + 'T00:00:00') - Date.now()) / 864e5) : 0);
const tel = (p?: string) => String(p || '').replace(/[^\d+]/g, '');

export default async function FamilyPage({ searchParams }: { searchParams: Promise<{ submitted?: string; updated?: string }> }) {
  const v = await getViewer();
  if (!v) redirect('/sign-in');
  if (!v.family) redirect('/register');
  const season = await getActiveSeason();
  if (!season) return <div className="page"><PortalHeader /><div className="page-body"><h1 className="page-title">No active season yet</h1></div></div>;
  const { submitted, updated } = await searchParams;
  const s = season.fields;

  const regs = (await familyRegistrations(v.family, season.id)).filter((r) => r.reg.fields.Status !== 'Cancelled');
  const inRegs = regs.filter((r) => r.reg.fields.Status === 'In');
  const bunkIds = inRegs.flatMap((r) => (r.bunk ? [r.bunk.id] : []));
  const grades = [...new Set(regs.map((r) => r.reg.fields.Grade))];
  const [counselors, updates, sched] = await Promise.all([
    byIds('Staff', inRegs.flatMap((r) => r.bunk?.fields.Counselors || [])),
    announcementsFor(season, { grades: inRegs.map((r) => r.reg.fields.Grade), bunkIds }),
    scheduleFor(season),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  const coming = sched.filter((x) => String(x.fields.Date) >= today && (!(x.fields.Who || []).length || (x.fields.Who as string[]).some((g) => grades.includes(g)))).slice(0, 3);
  const photos = bunkIds.length ? await photosOf(await albumsFor(season, bunkIds), 6) : [];
  const deposit = s['Deposit Per Girl'] || 0;
  const payLink = s['Payment Link'];
  const days = daysUntil(s['TT Start']);
  const nav = [{ href: '/family', label: 'Family page' }, ...inRegs.filter((r) => r.bunk).map((r) => ({ href: `/bunk/${r.bunk!.id}`, label: `${r.camper?.fields['First Name']}'s bunk` })), { href: '/info', label: 'Camp info' }];

  return (
    <div className="page">
      <PortalHeader items={nav} active="/family" />
      <div className="page-body">
        <div className="page-head">
          <div><p className="script">{s.Season}</p><h1 className="page-title">Hi, {v.family.fields['Family Name']} family</h1></div>
          {days > 0 && <span className="sticker" style={{ fontSize: 20, padding: '10px 18px' }}>Camp starts in <span style={{ color: 'var(--pink)', fontSize: 28, margin: '0 4px' }}>{days}</span> days</span>}
        </div>
        {submitted && <p className="notice notice-ok">Application received! Next step: pay the {nis(deposit)} deposit per girl.</p>}
        {updated && <p className="notice notice-ok">Your details are saved.</p>}
        {regs.length === 0 && (
          <div className="card pink" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}><h2 style={{ margin: 0 }}>No registrations for {s.Season} yet</h2><Link href="/register" className="btn btn-pink">Start the application</Link></div>
        )}

        <div className="row">
          <div className="main-col">
            {regs.map(({ reg, camper, bunk }) => {
              const f = reg.fields;
              const isIn = f.Status === 'In';
              const bunkStaff = counselors.filter((c) => (bunk?.fields.Counselors || []).includes(c.id));
              const owes = f.Balance ?? 0;
              return (
                <article key={reg.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <div><h2 style={{ margin: 0, fontSize: 24 }}>{camper?.fields['First Name']}</h2><p className="muted" style={{ margin: '2px 0 0', fontSize: 15 }}>{f.Program} · {shortGrade(f.Grade)} grade</p></div>
                    {statusPill(f.Status, f['Deposit Paid'])}
                  </div>
                  <StatusSteps status={f.Status} depositPaid={f['Deposit Paid']} />
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
                    {isIn && bunk ? (
                      <Link href={`/bunk/${bunk.id}`} className="lift" style={{ textDecoration: 'none', background: 'var(--navy)', color: '#fff', borderRadius: 18, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.2, color: 'var(--yellow)' }}>HER BUNK</span>
                        <span style={{ fontWeight: 800, fontSize: 19 }}>{bunk.fields['Bunk Name']} →</span>
                        {bunkStaff.length > 0 && <span style={{ fontSize: 14, color: '#C9CFE6' }}>Counselors {bunkStaff.map((c) => c.fields['Full Name']?.split(' ')[0]).join(' & ')}</span>}
                      </Link>
                    ) : (
                      <div style={{ background: 'var(--sky)', borderRadius: 18, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.2, color: 'var(--navy)' }}>HER BUNK</span>
                        <span style={{ fontWeight: 700, fontSize: 16 }}>{isIn ? 'Bunks are announced soon.' : 'Her bunk page opens once the deposit is in.'}</span>
                      </div>
                    )}
                    <div style={{ background: owes > 0 ? 'var(--hot-soft)' : '#E3F5EA', borderRadius: 18, padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 800, letterSpacing: 1.2, color: owes > 0 ? 'var(--pink-dark)' : '#17663D' }}>{f['Deposit Paid'] ? 'BALANCE' : 'DEPOSIT DUE'}</span>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                        <b style={{ fontSize: 24 }}>{owes > 0 ? nis(f['Deposit Paid'] ? owes : deposit) : 'Paid in full ✓'}</b>
                        {owes > 0 && payLink && <a href={payLink} target="_blank" rel="noreferrer" className="btn btn-pink btn-sm">Pay</a>}
                      </div>
                      <span style={{ fontSize: 13, color: 'var(--ink2)' }}>
                        {owes > 0 ? (f['Deposit Paid'] ? `Paid ${nis(f['Amount Paid'])} of ${nis(f.Price)} · due before ${fmtDate(s['TT Start'])}` : `Holds her spot · total ${nis(f.Price)}`) : `${nis(f.Price)} for the summer`}
                        {owes > 0 && !payLink && ' · pay in cash to Chani'}
                      </span>
                    </div>
                  </div>
                  {bunkStaff.length > 0 && (
                    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                      {bunkStaff.map((c) => c.fields.Phone && <a key={c.id} href={`tel:${tel(c.fields.Phone)}`} className="btn btn-ghost btn-sm">Call {c.fields['Full Name']?.split(' ')[0]} · {c.fields.Phone}</a>)}
                    </div>
                  )}
                  <div style={{ display: 'flex', gap: 18, fontSize: 14, borderTop: '1px solid #EEF0F7', paddingTop: 14, flexWrap: 'wrap' }}>
                    <Link href={`/family/edit?camper=${camper?.id}`}>Update health &amp; sizes</Link>
                    <Link href="/family/edit">Update family contact details</Link>
                  </div>
                </article>
              );
            })}

            {coming.length > 0 && (
              <section className="card">
                <h2>Coming up</h2>
                {coming.map((x) => (
                  <div key={x.id} style={{ display: 'grid', gridTemplateColumns: '130px 1fr auto', gap: 16, alignItems: 'center', padding: '14px 0', borderTop: '1px solid #EEF0F7' }}>
                    <b style={{ color: 'var(--pink)' }}>{dayLabel(x.fields.Date)}</b>
                    <span><b>{x.fields.Activity}</b>{x.fields['Notes for Parents'] && <span style={{ display: 'block', fontSize: 14, color: 'var(--ink2)', marginTop: 2 }}>{x.fields['Notes for Parents']}</span>}</span>
                    <span className="muted" style={{ fontSize: 14 }}>{x.fields.Start}{x.fields.End ? `–${x.fields.End}` : ''}</span>
                  </div>
                ))}
                {inRegs[0]?.bunk && <Link href={`/bunk/${inRegs[0].bunk.id}`} style={{ fontWeight: 700, fontSize: 14, display: 'inline-block', marginTop: 8 }}>Full schedule →</Link>}
              </section>
            )}

            <section style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 style={{ fontSize: 20, fontWeight: 800 }}>Latest photos</h2>
              {photos.length ? <><Gallery photos={photos} columns={3} /><span style={{ fontWeight: 700, fontSize: 14 }}>All albums are on her bunk page.</span></> : <p className="card muted" style={{ margin: 0 }}>Photos from her bunk appear here during camp.</p>}
            </section>
            <div><Link href="/register" className="btn btn-ghost">+ Register another daughter</Link></div>
          </div>

          <aside className="side-col">
            <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <h2 style={{ marginBottom: 6 }}>Updates</h2>
              {updates.length === 0 && <p className="muted" style={{ margin: 0 }}>Updates from camp will show here.</p>}
              {updates.slice(0, 6).map((a) => (
                <article key={a.id} style={{ borderLeft: `3px solid ${a.fields.Pinned ? 'var(--yellow)' : 'var(--hot-mid)'}`, padding: '4px 0 4px 14px', margin: '8px 0' }}>
                  <span className="eyebrow">{a.fields.Pinned ? 'Pinned · ' : ''}{(a.fields.Bunks || []).length ? 'Your bunk' : 'All parents'} · {fmtDate(String(a.fields['Post At'] || a.createdTime).slice(0, 10))}</span>
                  <p style={{ margin: '4px 0 2px', fontWeight: 700 }}>{a.fields.Title}</p>
                  <p style={{ margin: 0, fontSize: 14, lineHeight: 1.55, color: 'var(--ink2)', whiteSpace: 'pre-line' }}>{a.fields.Message}</p>
                </article>
              ))}
            </section>
            <section className="card pink dots" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <h2 style={{ margin: 0 }}>Need something?</h2>
              <span style={{ color: 'var(--ink2)', fontSize: 15 }}>Chani (Moddel) Reichman, director · 8–10 pm</span>
              <a href="tel:0548430486" className="btn btn-pink">Call 054-843-0486</a>
              <a href="mailto:totallyteensrbs@gmail.com" className="btn btn-ghost">Email Chani</a>
              <Link href="/info" style={{ fontWeight: 700, fontSize: 14, textAlign: 'center' }}>Camp info &amp; questions →</Link>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}
