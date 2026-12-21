import Link from 'next/link';
import { getActiveSeason, type Season } from '@/lib/data';
import { fmtDate, nis } from '@/lib/format';
import Gallery from '@/components/Gallery';
import VideoPlayer from '@/components/VideoPlayer';
import './home.css';

export const revalidate = 300; // refresh camp details from Airtable every 5 minutes

const FALLBACK: Season = { Season: 'Summer 2027', 'Summer Number': 7, 'TT Price': 1900, 'Beyond Price': 2200, 'Deposit Per Girl': 500, 'TT Start': '2027-08-09', 'TT End': '2027-08-27', 'Beyond Start': '2027-08-09', 'Beyond End': '2027-08-24', Hours: '9:30 – 3:00', Location: 'RBS A' };

// Width / height of each photo, so rows line up without cropping.
const AR: Record<string, number> = { g1: 1.335, g2: 1.776, g3: 1.333, g4: 1.335, g5: 1.333, g6: 1.335, g7: 1.333, g8: 1.776, g9: 1.776, g10: 1.333, p4: 1.335, p5: 1.777, p10: 1.333, p8: 1.333, p6: 1.777, p12: 1.333 };

const ord = (n?: number) => (n ? `${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) || n % 10 > 3 ? 0 : n % 10]}` : '');

export default async function Home() {
  let s: Season = FALLBACK;
  try { s = (await getActiveSeason())?.fields ?? FALLBACK; } catch { /* Airtable not connected yet */ }
  const open = s['Registration Open'] !== false;
  const ribbon = ['trips · ', 'awesome activities · ', 'a fun-packed overnight · ', 'exciting trips · ', 'next-level fun · '];

  return (
    <div className="home">
      <header className="topbar">
        <div className="topbar-in">
          <img src="/img/logo.png" alt="Totally Teens" style={{ height: 52 }} />
          <nav className="nav">
            <a href="#programs">Programs</a><a href="#summer">The summer</a><a href="#photos">Photos</a><a href="#staff">Join staff</a>
            <Link href="/go" className="btn btn-ghost btn-sm">Log in</Link>
            <Link href="/register" className="btn btn-pink btn-sm">Register</Link>
          </nav>
        </div>
      </header>

      {/* HERO */}
      <section className="hero" style={{ background: 'var(--sky)', padding: '72px 6% 0' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: 64, alignItems: 'center' }}>
          <div style={{ flex: '1 1 480px', minWidth: 0 }}>
            <p className="in1" style={{ margin: '0 0 20px', display: 'inline-flex', gap: 8, alignItems: 'center', background: '#fff', borderRadius: 999, padding: '8px 16px', fontWeight: 700, fontSize: 14 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--pink)' }} />
              {open ? `Registration for ${s.Season} is open` : `${s.Season} · coming soon`}
            </p>
            <h1 className="in2">THIS IS<br /><span className="script" style={{ color: 'var(--navy)', fontSize: '0.86em', display: 'inline-block', margin: '0 0 -12px 28px' }}>your</span><br />SUMMER</h1>
            <p className="in3" style={{ fontSize: 20, fontWeight: 500, lineHeight: 1.6, maxWidth: 500, margin: '28px 0 32px', color: 'var(--ink2)' }}>Exciting trips, a fun-packed overnight and awesome activities for Bais Yaakov girls finishing 6th, 7th and 8th grade.</p>
            <div className="in4" style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <Link href="/register" className="btn btn-pink btn-lg" style={{ boxShadow: '0 8px 20px rgba(214,54,127,.28)' }}>Register your daughter</Link>
              <a href="#video" className="btn btn-ghost btn-lg"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="#D6367F"><path d="M6 3l15 9-15 9z" /></svg>Watch the video</a>
            </div>
            <dl style={{ margin: '44px 0 0', display: 'flex', gap: 40, flexWrap: 'wrap' }}>
              {[['LOCATION', s.Location], ['HOURS', s.Hours], ['DATES', `${fmtDate(s['TT Start'])} – ${fmtDate(s['TT End'])}`]].map(([k, v]) => (
                <div key={k}><dt style={{ fontSize: 12, fontWeight: 700, letterSpacing: 1.2, color: 'var(--muted)' }}>{k}</dt><dd style={{ margin: '4px 0 0', fontWeight: 700, fontSize: 18 }}>{v}</dd></div>
              ))}
            </dl>
          </div>
          <div style={{ flex: '1 1 560px', minWidth: 0, position: 'relative', paddingBottom: 24 }}>
            <div className="para"><img src="/img/g1.jpg" alt="The whole camp together at the port" style={{ width: '100%', height: 'auto', display: 'block', borderRadius: 28, border: '8px solid #fff', boxShadow: '0 24px 48px rgba(31,42,107,.18)' }} /></div>
            <div style={{ position: 'absolute', right: -10, top: -36, width: 150, height: 150 }}>
              <svg aria-hidden="true" className="spin" width="150" height="150" viewBox="0 0 220 220" style={{ position: 'absolute', inset: 0 }}><path d="M198.0 110.0 A18 18 0 0 1 189.3 148.2 A18 18 0 0 1 164.9 178.8 A18 18 0 0 1 129.6 195.8 A18 18 0 0 1 90.4 195.8 A18 18 0 0 1 55.1 178.8 A18 18 0 0 1 30.7 148.2 A18 18 0 0 1 22.0 110.0 A18 18 0 0 1 30.7 71.8 A18 18 0 0 1 55.1 41.2 A18 18 0 0 1 90.4 24.2 A18 18 0 0 1 129.6 24.2 A18 18 0 0 1 164.9 41.2 A18 18 0 0 1 189.3 71.8 A18 18 0 0 1 198.0 110.0 Z" fill="#F2C624" /></svg>
              <p className="display" style={{ position: 'absolute', inset: 0, margin: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center', fontSize: 16, lineHeight: 1.05, color: 'var(--navy)', transform: 'rotate(-8deg)' }}>JOIN OUR<span className="script" style={{ color: 'var(--pink)', fontSize: 24 }}>{ord(s['Summer Number'])} amazing</span>SUMMER!</p>
            </div>
          </div>
        </div>
        <div style={{ overflow: 'hidden', marginTop: 24, lineHeight: 0 }}>
          <svg aria-hidden="true" className="flow" viewBox="0 0 2880 140" style={{ display: 'block', width: '200%', height: 'auto' }}>
            <path d="M0 70 Q360 0 720 70 T1440 70 T2160 70 T2880 70" fill="none" stroke="#E2468F" strokeWidth="54" />
            <path id="waveA" d="M0 70 Q360 0 720 70 T1440 70" fill="none" /><path id="waveB" d="M1440 70 Q1800 0 2160 70 T2880 70" fill="none" />
            {['waveA', 'waveB'].map((w) => (
              <text key={w} fontFamily="'Lilita One', sans-serif" fontSize="30" dy="11"><textPath href={`#${w}`} startOffset="1%">{ribbon.map((t, i) => <tspan key={i} fill={i % 2 ? '#fff' : '#F2C624'}>{t}</tspan>)}</textPath></text>
            ))}
          </svg>
        </div>
      </section>

      {/* PROGRAMS */}
      <section id="programs">
        <div className="wrap">
          <p className="script" style={{ margin: 0, textAlign: 'center', fontSize: 30, color: 'var(--pink)' }}>two programs, one amazing summer</p>
          <h2 className="sec reveal" style={{ margin: '4px 0 56px' }}>Choose your camp</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 32 }}>
            {[
              { cls: 'fl', logo: '/img/logo.png', bg: 'var(--sky)', eyebrow: 'FINISHING 6TH & 7TH GRADE', name: 'Totally Teens', dates: `${fmtDate(s['TT Start'])} – ${fmtDate(s['TT End'])}`, price: s['TT Price'], extra: ['Bunks', '6th · 7th, 20 girls each'], btn: 'btn-pink' },
              { cls: 'fr', logo: '/img/logo-beyond.png', bg: 'var(--navy)', eyebrow: 'FINISHING 8TH GRADE', name: 'Totally Teens Beyond', dates: `${fmtDate(s['Beyond Start'])} – ${fmtDate(s['Beyond End'])}`, price: s['Beyond Price'], extra: ['Extras', 'Exclusive trips'], btn: 'btn-navy' },
            ].map((p) => (
              <article key={p.name} className={`prog lift ${p.cls}`}>
                <div style={{ background: p.bg, padding: 36, display: 'flex', justifyContent: 'center' }}><img src={p.logo} alt={p.name} style={{ height: 120 }} /></div>
                <div style={{ padding: 36, display: 'flex', flexDirection: 'column', gap: 24, flexGrow: 1 }}>
                  <div><p className="eyebrow" style={{ margin: '0 0 6px' }}>{p.eyebrow}</p><h3 style={{ fontSize: 26, fontWeight: 800 }}>{p.name}</h3></div>
                  <dl>
                    <div><dt>Dates</dt><dd>{p.dates}</dd></div>
                    <div><dt>Cost</dt><dd>{nis(p.price)}</dd></div>
                    <div><dt>Hours</dt><dd>{s.Hours}</dd></div>
                    <div><dt>{p.extra[0]}</dt><dd>{p.extra[1]}</dd></div>
                  </dl>
                  <Link href="/register" className={`btn ${p.btn}`} style={{ marginTop: 'auto' }}>Register for {p.name.replace('Totally Teens ', '') === 'Totally Teens' ? 'Totally Teens' : 'Beyond'}</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* WHAT'S IN A SUMMER */}
      <section id="summer" style={{ background: 'var(--blush)' }}>
        <div className="wrap">
          <h2 className="sec reveal" style={{ marginBottom: 12 }}>What&apos;s in a summer</h2>
          <p style={{ margin: '0 auto 52px', textAlign: 'center', fontSize: 18, lineHeight: 1.6, maxWidth: 600, color: 'var(--ink2)' }}>Every day is planned. Trip days, theme days, an overnight and a goodbye night your daughter will talk about all year.</p>
          <Gallery rows={[3, 3]} photos={([['p4', 'Boating, tubing & water ski'], ['p5', 'The overnight'], ['p10', 'Biking & go-karting'], ['p8', 'Master Chef, Talent & Beauty day'], ['p6', 'Goodbye night'], ['p12', 'Game days']] as const).map(([img, cap]) => ({ src: `/img/${img}.jpg`, alt: cap, caption: cap, ar: AR[img] }))} />
        </div>
      </section>

      {/* WHOLE-CAMP BAND */}
      <section className="band" style={{ padding: 0, position: 'relative' }}>
        <img src="/img/g2.jpg" alt="The whole camp on the beach" style={{ width: '100%', height: 'auto', display: 'block' }} />
        <div style={{ position: 'absolute', inset: 'auto 0 0 0', padding: '120px 6% 40px', background: 'linear-gradient(transparent, rgba(20,28,74,.78))', color: '#fff' }}>
          <p className="display reveal" style={{ margin: 0, fontSize: 'clamp(34px, 5vw, 64px)', lineHeight: 1 }}>One camp. <span style={{ color: 'var(--yellow)' }}>One big family.</span></p>
        </div>
      </section>

      {/* VIDEO */}
      <section id="video" style={{ background: 'var(--navy)', color: '#fff' }}>
        <div style={{ maxWidth: 1040, margin: '0 auto', textAlign: 'center' }}>
          <p className="script" style={{ margin: 0, fontSize: 32, color: 'var(--yellow)' }}>see it for yourself</p>
          <h2 className="sec reveal" style={{ color: '#fff', margin: '4px 0 40px' }}>Last summer at Totally Teens</h2>
          <VideoPlayer url={s['Video URL']} poster="/img/g8.jpg" />
        </div>
      </section>

      {/* PHOTOS */}
      <section id="photos" style={{ paddingBottom: 64 }}>
        <div className="wrap">
          <h2 className="sec reveal" style={{ marginBottom: 48, color: 'var(--pink)' }}>Best summer. <span style={{ color: 'var(--navy)' }}>Every year.</span></h2>
          <Gallery rows={[2, 3, 3]} photos={['g3', 'g6', 'g4', 'g5', 'g7', 'g10', 'g8', 'g9'].map((p) => ({ src: `/img/${p}.jpg`, alt: 'Totally Teens campers together', ar: AR[p] }))} />
          <p className="muted" style={{ margin: '12px 0 0', textAlign: 'center', fontSize: 15 }}>Full albums are private. Parents see them after logging in.</p>
        </div>
      </section>

      {/* STEPS */}
      <section style={{ paddingTop: 64 }}>
        <div className="wrap">
          <h2 className="sec reveal" style={{ marginBottom: 48 }}>Three steps and you&apos;re in</h2>
          <ol className="steps3" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 28 }}>
            <li className="stepcard lift pp" style={{ background: 'var(--sky)' }}><span className="stepnum" style={{ background: 'var(--navy)', color: '#fff' }}>1</span><strong style={{ fontSize: 21 }}>Fill out the application</strong><span style={{ fontSize: 16, lineHeight: 1.6, color: 'var(--ink2)' }}>One family account for all your daughters. Returning families&apos; details are saved.</span></li>
            <li className="stepcard lift pp" style={{ background: 'var(--blush)' }}><span className="stepnum" style={{ background: 'var(--pink)', color: '#fff' }}>2</span><strong style={{ fontSize: 21 }}>Pay the deposit</strong><span style={{ fontSize: 16, lineHeight: 1.6, color: 'var(--ink2)' }}>{nis(s['Deposit Per Girl'])} per girl, online or in cash. The rest is paid before camp starts.</span></li>
            <li className="stepcard lift pp" style={{ background: 'var(--cream)' }}><span className="stepnum" style={{ background: 'var(--yellow)', color: 'var(--navy)' }}>3</span><strong style={{ fontSize: 21 }}>You&apos;re in!</strong><span style={{ fontSize: 16, lineHeight: 1.6, color: 'var(--ink2)' }}>See her bunk, schedule, updates and photos from your family page.</span></li>
          </ol>
          <div style={{ textAlign: 'center', marginTop: 44 }}><Link href="/register" className="btn btn-pink btn-lg">Start the application</Link></div>
        </div>
      </section>

      {/* STAFF */}
      <section id="staff" style={{ paddingTop: 0 }}>
        <div className="wrap zm" style={{ background: 'var(--orange)', borderRadius: 28, padding: '56px 64px', display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ flex: '1 1 480px', minWidth: 0 }}>
            <h2 className="display" style={{ fontSize: 44, color: 'var(--ink)', marginBottom: 10 }}>Join our staff</h2>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 600, lineHeight: 1.6 }}>Counselors, media and assistants. Apply online and track your application.</p>
          </div>
          <Link href="/staff" className="btn btn-navy btn-lg">Apply to join staff</Link>
        </div>
      </section>

      <footer style={{ background: 'var(--ink)', color: '#fff', padding: '56px 6%' }}>
        <div className="wrap" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 32, alignItems: 'center' }}>
          <img src="/img/logo.png" alt="Totally Teens" style={{ height: 64 }} />
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.8 }}>Chani (Moddel) Reichman · 054-843-0486 (8–10 pm)<br /><a href="mailto:totallyteensrbs@gmail.com" style={{ color: 'var(--yellow)' }}>totallyteensrbs@gmail.com</a></p>
        </div>
      </footer>
    </div>
  );
}
