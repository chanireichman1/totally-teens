import Link from 'next/link';
import { getActiveSeason, getFaq, type Season } from '@/lib/data';
import { fmtDate, nis } from '@/lib/format';
import SiteFooter from '@/components/SiteFooter';
import '../home.css';

export const revalidate = 300;

/** Everything a parent needs to know, in one place. Text comes from Airtable (Seasons → Camp Details, and the FAQ table). */
export default async function CampInfo() {
  let s: Season | undefined;
  try { s = (await getActiveSeason())?.fields; } catch { s = undefined; /* Airtable not reachable (e.g. local build) */ }
  const faq = await getFaq();
  // Camp Details: a heading line followed by its paragraph, blocks separated by a blank line.
  const blocks = String(s?.['Camp Details'] || '').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b) => {
    const [head, ...rest] = b.split('\n');
    return rest.length ? { head, body: rest.join('\n') } : { head: '', body: head };
  });

  return (
    <div className="page" style={{ background: '#fff' }}>
      <header className="topbar"><div className="topbar-in">
        <Link href="/"><img src="/img/logo.png" alt="Totally Teens home" style={{ height: 48 }} /></Link>
        <nav className="nav"><Link href="/">Home</Link><Link href="/info" className="active">Camp info</Link><Link href="/go" className="btn btn-ghost btn-sm">Log in</Link><Link href="/register" className="btn btn-pink btn-sm">Register</Link></nav>
      </div></header>
      <section className="dots" style={{ background: 'var(--hot-soft)', padding: '56px 6%' }}>
        <div className="wrap">
          <p className="script" style={{ margin: 0, fontSize: 30, color: 'var(--pink)' }}>{s?.Season}</p>
          <h1 className="display" style={{ fontSize: 60, color: 'var(--navy)', margin: '0 0 24px' }}><span className="squiggle">Camp info</span></h1>
          {s && (
            <div className="facts">
              <span><small>Totally Teens</small>{fmtDate(s['TT Start'])} – {fmtDate(s['TT End'])}</span>
              <span><small>Beyond</small>{fmtDate(s['Beyond Start'])} – {fmtDate(s['Beyond End'])}</span>
              <span><small>Hours</small>{s.Hours}</span>
              <span><small>Location</small>{s.Location}</span>
              <span><small>Price</small>{nis(s['TT Price'])} · Beyond {nis(s['Beyond Price'])}</span>
              <span><small>Deposit</small>{nis(s['Deposit Per Girl'])} per girl</span>
            </div>
          )}
        </div>
      </section>
      <div className="wrap" style={{ padding: '56px 24px 80px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: 56, alignItems: 'start' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
          <h2 className="display" style={{ fontSize: 36, color: 'var(--navy)' }}>Camp details</h2>
          {blocks.map((b, i) => (
            <div key={i}>
              {b.head && <h3 style={{ fontSize: 18, fontWeight: 800, margin: '0 0 6px', display: 'flex', gap: 10, alignItems: 'center' }}><span className="spark" />{b.head}</h3>}
              <p style={{ margin: 0, fontSize: 16, lineHeight: 1.7, color: 'var(--ink2)', whiteSpace: 'pre-line' }}>{b.body}</p>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h2 className="display" style={{ fontSize: 36, color: 'var(--navy)' }}>Questions</h2>
          <div className="faq">{faq.map((q) => <details key={q.id}><summary>{q.fields.Question}</summary><p>{q.fields.Answer}</p></details>)}</div>
          <div className="card pink" style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <b style={{ fontSize: 18 }}>Still have a question?</b>
            <span style={{ color: 'var(--ink2)' }}>Chani (Moddel) Reichman, director</span>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><a href="tel:0548430486" className="btn btn-pink">Call 054-843-0486</a><a href="mailto:totallyteensrbs@gmail.com" className="btn btn-ghost">Email</a></div>
          </div>
        </div>
      </div>
      <SiteFooter season={s} />
    </div>
  );
}
