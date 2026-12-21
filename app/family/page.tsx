import Link from 'next/link';
import { redirect } from 'next/navigation';
import PortalHeader from '@/components/PortalHeader';
import StatusSteps, { statusPill } from '@/components/StatusSteps';
import Gallery from '@/components/Gallery';
import { getActiveSeason, getViewer, familyRegistrations, announcementsFor, byIds, shortGrade } from '@/lib/data';
import { albumsFor, photosOf } from '@/lib/albums';
import { nis, fmtDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function FamilyPage({ searchParams }: { searchParams: Promise<{ submitted?: string }> }) {
  const v = await getViewer();
  if (!v) redirect('/sign-in');
  if (!v.family) redirect('/register');
  const season = await getActiveSeason();
  if (!season) return <div className="page"><PortalHeader /><div className="page-body"><h1 className="page-title">No active season yet</h1></div></div>;
  const { submitted } = await searchParams;

  const regs = (await familyRegistrations(v.family, season.id)).filter((r) => r.reg.fields.Status !== 'Cancelled');
  const inRegs = regs.filter((r) => r.reg.fields.Status === 'In');
  const bunkIds = inRegs.flatMap((r) => (r.bunk ? [r.bunk.id] : []));
  const counselors = await byIds('Staff', inRegs.flatMap((r) => r.bunk?.fields.Counselors || []));
  const updates = await announcementsFor(season, { grades: inRegs.map((r) => r.reg.fields.Grade), bunkIds });
  const photos = bunkIds.length ? await photosOf(await albumsFor(season, bunkIds), 12) : [];
  const deposit = season.fields['Deposit Per Girl'] || 0;
  const payLink = season.fields['Payment Link'];
  const nav = [{ href: '/family', label: 'Family page' }, ...inRegs.filter((r) => r.bunk).map((r) => ({ href: `/bunk/${r.bunk!.id}`, label: `${r.camper?.fields['First Name']}'s bunk` })), { href: '/register', label: 'Add a daughter' }];

  return (
    <div className="page">
      <PortalHeader items={nav} active="/family" />
      <div className="page-body">
        <div>
          <p className="script" style={{ margin: 0, fontSize: 28, color: 'var(--pink)' }}>{season.fields.Season}</p>
          <h1 className="page-title">Hi, {v.family.fields['Family Name']} family</h1>
        </div>
        {submitted && <p className="notice notice-ok">Application received! Next step: pay the {nis(deposit)} deposit per girl.</p>}
        {regs.length === 0 && (
          <div className="card"><h2>No registrations for {season.fields.Season} yet</h2><Link href="/register" className="btn btn-pink">Start the application</Link></div>
        )}

        <div className="grid2">
          {regs.map(({ reg, camper, bunk }) => {
            const f = reg.fields;
            const isIn = f.Status === 'In';
            const bunkStaff = counselors.filter((c) => (bunk?.fields.Counselors || []).includes(c.id));
            return (
              <article key={reg.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                  <div><h2 style={{ margin: 0, fontSize: 22 }}>{camper?.fields['First Name']}</h2><p className="muted" style={{ margin: '2px 0 0', fontSize: 15 }}>{f.Program} · {shortGrade(f.Grade)} grade</p></div>
                  {statusPill(f.Status, f['Deposit Paid'])}
                </div>
                <StatusSteps status={f.Status} depositPaid={f['Deposit Paid']} />
                {!isIn && !f['Deposit Paid'] && (
                  <div style={{ background: 'var(--blush)', borderRadius: 16, padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 15, lineHeight: 1.5 }}>Pay the deposit to hold {camper?.fields['First Name']}&apos;s spot.<br /><span className="muted">Paying cash? We&apos;ll mark it when we get it.</span></span>
                    {payLink ? <a href={payLink} target="_blank" rel="noreferrer" className="btn btn-pink">Pay deposit · {nis(deposit)}</a> : <span className="muted">Online payment coming soon</span>}
                  </div>
                )}
                {isIn && bunk && (
                  <Link href={`/bunk/${bunk.id}`} style={{ textDecoration: 'none', background: 'var(--navy)', color: '#fff', borderRadius: 16, padding: '18px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                    <span>
                      <span style={{ display: 'block', fontSize: 12, fontWeight: 700, letterSpacing: 1.2, color: 'var(--yellow)' }}>HER BUNK</span>
                      <span style={{ fontWeight: 800, fontSize: 18 }}>{bunk.fields['Bunk Name']}</span>
                      {bunkStaff.length > 0 && <span style={{ display: 'block', fontSize: 14, color: '#C9CFE6', marginTop: 4 }}>{bunkStaff.map((c) => `${c.fields['Full Name']?.split(' ')[0]} ${c.fields.Phone || ''}`).join(' · ')}</span>}
                    </span>
                    <span style={{ fontWeight: 700 }}>Open →</span>
                  </Link>
                )}
                {isIn && !bunk && <p className="muted" style={{ margin: 0 }}>Bunk assignment coming soon.</p>}
                {!isIn && <p className="muted" style={{ margin: 0, fontSize: 15 }}>Her bunk page opens once she&apos;s in.</p>}
                {(f['Deposit Paid'] || isIn) && (f.Balance ?? 0) > 0 && (
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 15, color: 'var(--ink2)', gap: 12, flexWrap: 'wrap' }}>
                    <span>Balance {nis(f.Balance)} · due before {fmtDate(season.fields['TT Start'])}</span>
                    {payLink && <a href={payLink} target="_blank" rel="noreferrer" style={{ fontWeight: 700 }}>Pay balance</a>}
                  </div>
                )}
              </article>
            );
          })}
        </div>

        <div className="row">
          <section className="main-col" style={{ flex: '1 1 420px', gap: 14 }}>
            <h2 style={{ fontSize: 20, fontWeight: 800 }}>Camp updates</h2>
            {updates.length === 0 && <p className="muted">Updates from camp will show here.</p>}
            {updates.slice(0, 8).map((a) => (
              <article key={a.id} className="card" style={{ padding: '20px 22px', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <span className="eyebrow">{(a.fields.Bunks || []).length ? 'Your bunk' : (a.fields.Audience || []).includes('All parents') ? 'All parents' : 'Camp'} · {fmtDate(a.fields['Post At'] || a.createdTime.slice(0, 10))}{a.fields.Pinned ? ' · Pinned' : ''}</span>
                <strong style={{ fontSize: 17 }}>{a.fields.Title}</strong>
                <span style={{ fontSize: 15, lineHeight: 1.6, color: 'var(--ink2)', whiteSpace: 'pre-line' }}>{a.fields.Message}</span>
              </article>
            ))}
          </section>
          <section className="side-col" style={{ flex: '1 1 520px', gap: 14 }}>
            <h2 style={{ fontSize: 20, fontWeight: 800 }}>Latest photos</h2>
            {photos.length ? <Gallery photos={photos} columns={3} /> : <p className="muted">Photos appear here during camp.</p>}
          </section>
        </div>
      </div>
    </div>
  );
}
