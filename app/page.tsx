import Link from 'next/link';
import { getActiveSeason, getFaq, type Season } from '@/lib/data';
import { fmtDate, nis } from '@/lib/format';
import Gallery from '@/components/Gallery';
import VideoPlayer from '@/components/VideoPlayer';
import SiteFooter from '@/components/SiteFooter';
import './home.css';

export const revalidate = 300; // refresh camp details from Airtable every 5 minutes

const FALLBACK: Season = { Season: 'Summer 2027', 'Summer Number': 7, 'TT Price': 1900, 'Beyond Price': 2200, 'Deposit Per Girl': 500, 'TT Start': '2027-08-09', 'TT End': '2027-08-27', 'Beyond Start': '2027-08-09', 'Beyond End': '2027-08-24', Hours: '9:30 – 3:00', Location: 'RBS A' };

// Width / height of each photo, so rows line up without cropping.
const AR: Record<string, number> = { g2: 1.776, p4: 1.335, p5: 1.777, p10: 1.333, p8: 1.333, p6: 1.777, p12: 1.333 };

const ord = (n?: number) => (n ? `${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) || n % 10 > 3 ? 0 : n % 10]}` : '');

export default async function Home() {
  let s: Season = FALLBACK;
  try { s = (await getActiveSeason())?.fields ?? FALLBACK; } catch { /* Airtable not connected yet */ }
  const faq = await getFaq();
  const open = s['Registration Open'] !== false;
  const ribbon = ['trips · ', 'awesome activities · ', 'a fun-packed overnight · ', 'exciting trips · ', 'next-level fun · '];
  const facts = [
    [`${fmtDate(s['TT Start'])} – ${fmtDate(s['TT End'])}`, 'dates'],
    [s.Hours, 'daily'],
    [s.Location, 'location'],
    [nis(Math.min(s['TT Price'] || 0, s['Beyond Price'] || s['TT Price'] || 0)), 'from'],
  ];

  return (
    <div className="home">
      <header className="topbar">
        <div className="topbar-in">
          <img src="/img/logo.png" alt="Totally Teens" style={{ height: 52 }} />
          <nav className="nav">
            <a href="#programs">Programs</a><a href="#summer">The summer</a><a href="#faq">Questions</a><Link href="/info">Camp info</Link><a href="#staff">Work with us</a>
            <Link href="/go" className="btn btn-ghost btn-sm">Log in</Link>
            <Link href="/register" className="btn btn-pink btn-sm">Register</Link>
          </nav>
        </div>
      </header>

      {/* HERO: the video is the star */}
      <section className="hero dots" style={{ background: 'var(--hot-soft)', padding: '64px 6% 0' }}>
        <div style={{ maxWidth: 1240, margin: '0 auto', display: 'flex', flexWrap: 'wrap', gap: 56, alignItems: 'center' }}>
          <div style={{ flex: '1 1 440px', minWidth: 0 }}>
            <p className="in1" style={{ margin: '0 0 22px', display: 'inline-flex', gap: 8, alignItems: 'center', background: '#fff', borderRadius: 999, padding: '8px 16px', fontWeight: 700, fontSize: 14 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: open ? '#17A34A' : 'var(--pink)' }} />
              {open ? `Registration for ${s.Season} is open` : `${s.Season} · coming soon`}
            </p>
            <h1 className="in2">This is <span className="script" style={{ color: 'var(--navy)', fontSize: '.9em' }}>your</span><br />summer<span className="spark" style={{ width: 34, height: 34, marginLeft: 10, verticalAlign: 'top' }} /></h1>
            <p className="in3" style={{ fontSize: 20, fontWeight: 500, lineHeight: 1.6, maxWidth: 500, margin: '22px 0 24px', color: 'var(--ink2)' }}>Exciting trips, a fun-packed overnight and awesome activity days for Bais Yaakov girls finishing 6th, 7th and 8th grade.</p>
            <div className="in3 facts">
              {facts.map(([v, k]) => <span key={k}><small>{k}</small>{v}</span>)}
            </div>
            <div className="in4" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 28 }}>
              <Link href="/register" className="btn btn-pink btn-lg">Register your daughter</Link>
              <Link href="/info" className="btn btn-ghost btn-lg">Camp info</Link>
            </div>
            <p className="in4" style={{ margin: '16px 0 0', fontSize: 14, color: 'var(--ink2)' }}>{nis(s['Deposit Per Girl'])} deposit holds her spot. Coming back? <Link href="/go" style={{ fontWeight: 700 }}>Log in</Link> and your details are already filled in.</p>
          </div>
          <div id="video" className="in3" style={{ flex: '1 1 600px', minWidth: 0, position: 'relative', paddingBottom: 12 }}>
            <span className="sticker pink" style={{ position: 'absolute', zIndex: 2, left: -14, top: -18, fontSize: 20, padding: '8px 18px' }}>▶ Watch last summer</span>
            <VideoPlayer url={s['Video URL']} poster="/img/g1.jpg" />
            <span className="sticker" style={{ position: 'absolute', zIndex: 2, right: -10, bottom: -6, fontSize: 18, transform: 'rotate(4deg)' }}>Join our {ord(s['Summer Number'])} amazing summer!</span>
          </div>
        </div>
        <div style={{ overflow: 'hidden', marginTop: 48, lineHeight: 0 }}>
          <svg aria-hidden="true" className="flow" viewBox="0 0 2880 140" style={{ display: 'block', width: '200%', height: 'auto' }}>
            <path d="M0 70 Q360 0 720 70 T1440 70 T2160 70 T2880 70" fill="none" stroke="#E5177E" strokeWidth="54" />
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
          <h2 className="sec reveal" style={{ margin: '4px 0 56px' }}><span className="squiggle">Choose her camp</span></h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 32 }}>
            {[
              { cls: 'fl', logo: '/img/logo.png', bg: 'var(--hot-soft)', eyebrow: 'Finishing 6th & 7th grade', name: 'Totally Teens', short: 'Totally Teens', dates: `${fmtDate(s['TT Start'])} – ${fmtDate(s['TT End'])}`, price: s['TT Price'], inc: ['Trip days and theme days', 'The famous overnight', 'Goodbye night', 'Two counselors in every bunk'], btn: 'btn-pink' },
              { cls: 'fr', logo: '/img/logo-beyond.png', bg: 'var(--navy)', eyebrow: 'Finishing 8th grade', name: 'Totally Teens Beyond', short: 'Beyond', dates: `${fmtDate(s['Beyond Start'])} – ${fmtDate(s['Beyond End'])}`, price: s['Beyond Price'], inc: ['Everything in Totally Teens', 'Trips only for the oldest girls', 'Its own Beyond bunk', 'Two counselors in the bunk'], btn: 'btn-navy' },
            ].map((p) => (
              <article key={p.name} className={`prog lift ${p.cls}`}>
                <div className={p.cls === 'fl' ? 'dots' : ''} style={{ background: p.bg, padding: 32, display: 'flex', justifyContent: 'center' }}><img src={p.logo} alt={p.name} style={{ height: 112 }} /></div>
                <div style={{ padding: 32, display: 'flex', flexDirection: 'column', gap: 20, flexGrow: 1 }}>
                  <div><p className="eyebrow" style={{ margin: '0 0 6px' }}>{p.eyebrow}</p><h3 style={{ fontSize: 26, fontWeight: 800 }}>{p.name}</h3></div>
                  <div style={{ display: 'flex', gap: 28, borderTop: '1px solid #EEF0F7', paddingTop: 18 }}>
                    <div><small className="muted" style={{ fontWeight: 600 }}>Whole summer</small><b style={{ display: 'block', fontSize: 24 }}>{nis(p.price)}</b></div>
                    <div><small className="muted" style={{ fontWeight: 600 }}>Dates</small><b style={{ display: 'block', fontSize: 24 }}>{p.dates}</b></div>
                  </div>
                  <ul className="inc">{p.inc.map((x) => <li key={x}>{x}</li>)}</ul>
                  <Link href="/register" className={`btn ${p.btn}`} style={{ marginTop: 'auto' }}>Register for {p.short}</Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* WHAT'S IN A SUMMER */}
      <section id="summer" className="dots" style={{ background: 'var(--hot-soft)' }}>
        <div className="wrap">
          <h2 className="sec reveal" style={{ marginBottom: 12 }}>What&apos;s in a <span style={{ color: 'var(--pink)' }}>summer</span></h2>
          <p style={{ margin: '0 auto 48px', textAlign: 'center', fontSize: 18, lineHeight: 1.6, maxWidth: 600, color: 'var(--ink2)' }}>Every day is planned. Trip days, theme days, an overnight and a goodbye night your daughter will talk about all year.</p>
          <Gallery rows={[3, 3]} photos={([['p4', 'Boating, tubing & water ski'], ['p5', 'The overnight'], ['p10', 'Biking & go-karting'], ['p8', 'Master Chef, Talent & Beauty day'], ['p6', 'Goodbye night'], ['p12', 'Game days']] as const).map(([img, cap]) => ({ src: `/img/${img}.jpg`, alt: cap, caption: cap, ar: AR[img] }))} />
        </div>
      </section>

      {/* WHOLE-CAMP BAND */}
      <section className="band" style={{ padding: 0, position: 'relative' }}>
        <img src="/img/g2.jpg" alt="The whole camp on the beach" style={{ width: '100%', height: 'auto', display: 'block' }} />
        <div style={{ position: 'absolute', inset: 'auto 0 0 0', padding: '120px 6% 40px', background: 'linear-gradient(transparent, rgba(20,28,74,.78))', color: '#fff' }}>
          <p className="display reveal" style={{ margin: 0, fontSize: 'clamp(34px, 5vw, 64px)', lineHeight: 1 }}>One camp. <span style={{ color: 'var(--pink-brand)' }}>One big family.</span></p>
        </div>
      </section>

      {/* STEPS */}
      <section>
        <div className="wrap">
          <h2 className="sec reveal" style={{ marginBottom: 48 }}>Three steps and <span className="hl">she&apos;s in</span></h2>
          <ol className="steps3" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 28 }}>
            <li className="stepcard lift pp" style={{ background: 'var(--sky)' }}><span className="stepnum" style={{ background: 'var(--navy)', color: '#fff' }}>1</span><strong style={{ fontSize: 21 }}>Fill out the application</strong><span style={{ fontSize: 16, lineHeight: 1.6, color: 'var(--ink2)' }}>About 5 minutes. One family account for all your daughters.</span></li>
            <li className="stepcard lift pp" style={{ background: 'var(--hot-soft)' }}><span className="stepnum" style={{ background: 'var(--pink)', color: '#fff' }}>2</span><strong style={{ fontSize: 21 }}>Pay the {nis(s['Deposit Per Girl'])} deposit</strong><span style={{ fontSize: 16, lineHeight: 1.6, color: 'var(--ink2)' }}>Online or in cash. The balance is paid before camp starts.</span></li>
            <li className="stepcard lift pp" style={{ background: 'var(--cream)' }}><span className="stepnum" style={{ background: 'var(--yellow)', color: 'var(--navy)' }}>3</span><strong style={{ fontSize: 21 }}>She&apos;s in!</strong><span style={{ fontSize: 16, lineHeight: 1.6, color: 'var(--ink2)' }}>See her bunk, counselors, schedule, updates and photos on your family page.</span></li>
          </ol>
          <div style={{ textAlign: 'center', marginTop: 44 }}><Link href="/register" className="btn btn-pink btn-lg">Start the application</Link></div>
        </div>
      </section>

      {/* QUESTIONS */}
      {faq.length > 0 && (
        <section id="faq" style={{ paddingTop: 24 }}>
          <div className="wrap" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(380px, 100%), 1fr))', gap: 48, alignItems: 'start' }}>
            <div>
              <p className="script" style={{ margin: 0, fontSize: 28, color: 'var(--pink)' }}>good to know</p>
              <h2 className="display" style={{ fontSize: 48, color: 'var(--navy)', margin: '4px 0 16px' }}>Questions parents ask</h2>
              <p style={{ margin: '0 0 24px', fontSize: 17, lineHeight: 1.6, color: 'var(--ink2)' }}>Something else on your mind? Call or email Chani and you&apos;ll get an answer the same day.</p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}><a href="tel:0548430486" className="btn btn-navy">Call 054-843-0486</a><a href="mailto:totallyteensrbs@gmail.com" className="btn btn-ghost">Email Chani</a></div>
            </div>
            <div className="faq">
              {faq.map((q, i) => (
                <details key={q.id} open={i === 0}><summary>{q.fields.Question}</summary><p>{q.fields.Answer}</p></details>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* STAFF */}
      <section id="staff" style={{ paddingTop: 24 }}>
        <div className="wrap zm dots" style={{ background: 'var(--pink)', borderRadius: 28, padding: '52px 60px', display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'center', justifyContent: 'space-between', color: '#fff', backgroundImage: 'radial-gradient(rgba(255,255,255,.16) 1.6px, transparent 1.7px)' }}>
          <div style={{ flex: '1 1 480px', minWidth: 0 }}>
            <h2 className="display" style={{ fontSize: 44, marginBottom: 10 }}>Join our staff</h2>
            <p style={{ margin: 0, fontSize: 18, fontWeight: 600, lineHeight: 1.6 }}>Counselors, media and assistants. Apply online and follow your application.</p>
          </div>
          <Link href="/staff" className="btn btn-lg" style={{ background: 'var(--yellow)', color: 'var(--ink)' }}>Apply to join staff</Link>
        </div>
      </section>

      <SiteFooter season={s} />
    </div>
  );
}
