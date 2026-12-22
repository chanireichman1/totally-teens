import { staffPhoto } from '@/lib/photos';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import PortalHeader from '@/components/PortalHeader';
import Albums from '@/components/Albums';
import Avatar from '@/components/Avatar';
import { getActiveSeason, getViewer, canSeeBunk, announcementsFor, scheduleFor, byIds, get } from '@/lib/data';
import { albumsFor, photosOf } from '@/lib/albums';
import { dayLabel, fmtDate } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default async function BunkPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const v = await getViewer();
  if (!v) redirect('/sign-in');
  if (!/^rec[A-Za-z0-9]{14}$/.test(id)) notFound();
  const [season, bunk] = await Promise.all([getActiveSeason(), get('Bunks', id).catch(() => null)]);
  if (!season || !bunk || !(bunk.fields.Season || []).includes(season.id)) notFound();
  if (!(await canSeeBunk(v, bunk))) redirect('/go');

  const grade: string = bunk.fields.Grade;
  const beyond = bunk.fields.Program === 'Totally Teens Beyond';
  const [staff, updates, schedule, albums] = await Promise.all([
    byIds('Staff', bunk.fields.Counselors || []),
    announcementsFor(season, { grades: [grade], bunkIds: [bunk.id] }),
    scheduleFor(season, grade),
    albumsFor(season, [bunk.id]),
  ]);
  const photos = await photosOf(albums);
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = schedule.filter((s) => String(s.fields.Date) >= today);
  const next = upcoming[0];
  const byDay = (rows: typeof schedule) => [...new Set(rows.map((r) => r.fields.Date as string))].map((d) => ({ d, items: rows.filter((r) => r.fields.Date === d) }));
  const comingDays = byDay(upcoming);
  const pastDays = byDay(schedule.filter((s) => String(s.fields.Date) < today));
  const dayCard = ({ d, items }: { d: string; items: typeof schedule }) => (
    <div key={d} className={`daycard${d === today ? ' today' : ''}`}>
      <div className="daybadge"><span>{new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short' })}</span><b>{Number(d.slice(8))}</b><span>{new Date(d + 'T12:00:00').toLocaleDateString('en-US', { month: 'short' })}</span></div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {d === today && <span className="pill pill-pink" style={{ alignSelf: 'flex-start' }}>Today</span>}
        {items.map((x) => (
          <div key={x.id}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}><b style={{ fontSize: 17 }}>{x.fields.Activity}</b><span className="muted" style={{ fontSize: 14, fontWeight: 600 }}>{x.fields.Start}{x.fields.End ? ` – ${x.fields.End}` : ''}</span></div>
            {x.fields.Type && x.fields.Type !== 'Regular day' && <span className="eyebrow">{x.fields.Type}</span>}
            {x.fields['Notes for Parents'] && <p style={{ margin: '4px 0 0', fontSize: 15, lineHeight: 1.55, color: 'var(--ink2)', whiteSpace: 'pre-line' }}>{x.fields['Notes for Parents']}</p>}
          </div>
        ))}
      </div>
    </div>
  );
  const back = v.isDirector ? { href: '/admin', label: 'Director' } : v.isActiveStaff && v.staff ? { href: '/staff', label: 'Staff portal' } : { href: '/family', label: 'Family page' };

  return (
    <div className="page">
      <PortalHeader items={[back]} />
      <section className="dots" style={{ background: 'var(--hot-soft)', padding: '40px 24px' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', gap: 36, alignItems: 'center', flexWrap: 'wrap' }}>
          <img src={beyond ? '/img/logo-beyond.png' : '/img/logo.png'} alt="" style={{ height: 120 }} />
          <div style={{ flex: '1 1 400px' }}>
            <p className="script" style={{ color: 'var(--pink)', margin: 0, fontSize: 28 }}>{season.fields.Season}</p>
            <h1 className="display" style={{ fontSize: 52, margin: '0 0 6px', color: 'var(--navy)' }}><span className="squiggle">{bunk.fields['Bunk Name']}</span></h1>
            <p style={{ margin: '14px 0 0', color: 'var(--ink2)', fontWeight: 600 }}>{staff.length ? `Counselors ${staff.map((s) => s.fields['Full Name']?.split(' ')[0]).join(' & ')}` : 'Counselors coming soon'}{bunk.fields.Tagline ? ` · ${bunk.fields.Tagline}` : ''}</p>
          </div>
        </div>
      </section>

      <div className="page-body">
        <div className="row">
          <div className="main-col">
            {next && (
              <section style={{ background: 'var(--cream)', borderRadius: 22, padding: '28px 32px', display: 'flex', gap: 28, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ flex: '1 1 260px' }}>
                  <p className="eyebrow" style={{ color: '#7A5600', margin: 0 }}>{next.fields.Date === today ? 'Today' : 'Coming up'} · {dayLabel(next.fields.Date)}</p>
                  <h2 className="display" style={{ fontSize: 38, color: 'var(--navy)', marginTop: 4 }}>{next.fields.Activity}</h2>
                  <p style={{ margin: '4px 0 0', fontWeight: 700 }}>{next.fields.Start}{next.fields.End ? ` – ${next.fields.End}` : ''}</p>
                </div>
                {next.fields['Notes for Parents'] && <p style={{ flex: '1 1 280px', margin: 0, fontSize: 16, lineHeight: 1.7, fontWeight: 600, whiteSpace: 'pre-line' }}>{next.fields['Notes for Parents']}</p>}
              </section>
            )}
            <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <h2 style={{ fontSize: 24, fontWeight: 800 }}>Schedule</h2>
              {schedule.length === 0 && <p className="card muted" style={{ margin: 0 }}>The schedule will be posted soon.</p>}
              {comingDays.map(dayCard)}
              {pastDays.length > 0 && (
                <details className="card" style={{ padding: '16px 22px' }}><summary style={{ fontWeight: 700, cursor: 'pointer' }}>Earlier days ({pastDays.length})</summary><div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginTop: 14 }}>{pastDays.map(dayCard)}</div></details>
              )}
            </section>
          </div>
          <div className="side-col">
            <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <h2 style={{ margin: 0 }}>Counselors</h2>
              {staff.length === 0 && <p className="muted" style={{ margin: 0 }}>Coming soon.</p>}
              {staff.map((c) => (
                <div key={c.id} style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                  <Avatar name={c.fields['Full Name']} photo={staffPhoto(c.fields, 160)} size={64} />
                  <div>
                    <strong style={{ fontSize: 16 }}>{c.fields['Full Name']}</strong>
                    {c.fields['Bio for Parents'] && <p style={{ margin: '2px 0 0', fontSize: 14, lineHeight: 1.5, color: 'var(--ink2)' }}>{c.fields['Bio for Parents']}</p>}
                    {c.fields.Phone && <a href={`tel:${String(c.fields.Phone).replace(/[^\d+]/g, '')}`} style={{ display: 'inline-block', marginTop: 4, fontWeight: 700, fontSize: 14 }}>{c.fields.Phone}</a>}
                  </div>
                </div>
              ))}
            </section>
            <section className="card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <h2 style={{ margin: 0 }}>Updates</h2>
              {updates.length === 0 && <p className="muted" style={{ margin: 0 }}>No updates yet.</p>}
              {updates.slice(0, 6).map((a) => (
                <article key={a.id} style={{ display: 'flex', flexDirection: 'column', gap: 4, borderBottom: '1px solid #EEF0F7', paddingBottom: 12 }}>
                  <span className="eyebrow">{fmtDate(a.fields['Post At'] || a.createdTime.slice(0, 10))}</span>
                  <strong>{a.fields.Title}</strong>
                  <span style={{ fontSize: 14, color: 'var(--ink2)', lineHeight: 1.5, whiteSpace: 'pre-line' }}>{a.fields.Message}</span>
                </article>
              ))}
            </section>
          </div>
        </div>

        <section id="photos" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 style={{ fontSize: 24, fontWeight: 800 }}>Albums</h2>
          {photos.length ? <Albums albums={albums.map((a) => ({ id: a.id, name: a.fields.Album, date: a.fields.Date }))} photos={photos} /> : <p className="muted">Photos appear here during camp.</p>}
        </section>
        <p className="muted" style={{ fontSize: 13 }}>Photos are private to families and staff of this bunk. Please don&apos;t share them publicly. <Link href="/family">Back to family page</Link></p>
      </div>
    </div>
  );
}
