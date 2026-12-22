import Link from 'next/link';
import type { Season } from '@/lib/data';
import { fmtDate } from '@/lib/format';

export default function SiteFooter({ season: s }: { season?: Season | null }) {
  return (
    <footer style={{ background: 'var(--ink)', color: '#C9CFE6', padding: '56px 6% 40px' }}>
      <div className="wrap" style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 40, fontSize: 15, lineHeight: 1.8 }}>
        <div><img src="/img/logo.png" alt="Totally Teens" style={{ height: 64 }} /><p style={{ margin: '8px 0 0' }}>Summer camp for Bais Yaakov girls · {s?.Location || 'RBS A'}</p></div>
        {s && <div><b style={{ color: '#fff' }}>{s.Season}</b><br />{fmtDate(s['TT Start'])} – {fmtDate(s['TT End'])} · {s.Hours}<br />{s['Registration Open'] !== false ? 'Registration open' : 'Registration closed'}</div>}
        <div><b style={{ color: '#fff' }}>Contact</b><br />Chani (Moddel) Reichman<br /><a href="tel:0548430486" style={{ color: '#C9CFE6' }}>054-843-0486</a> (8–10 pm)<br /><a href="mailto:totallyteensrbs@gmail.com" style={{ color: 'var(--yellow)' }}>totallyteensrbs@gmail.com</a></div>
        <div><b style={{ color: '#fff' }}>Links</b><br /><Link href="/register" style={{ color: '#C9CFE6' }}>Register</Link><br /><Link href="/go" style={{ color: '#C9CFE6' }}>Parent login</Link><br /><Link href="/info" style={{ color: '#C9CFE6' }}>Camp info</Link><br /><Link href="/staff" style={{ color: '#C9CFE6' }}>Work with us</Link></div>
      </div>
    </footer>
  );
}
