import Link from 'next/link';
import { UserButton } from '@clerk/nextjs';

type Item = { href: string; label: string };

export default function PortalHeader({ items = [], active, badge }: { items?: Item[]; active?: string; badge?: string }) {
  return (
    <header className="topbar">
      <div className="topbar-in">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <Link href="/"><img src="/img/logo.png" alt="Totally Teens home" style={{ height: 44, display: 'block' }} /></Link>
          {badge && <span className="pill" style={{ background: 'var(--orange)', color: 'var(--ink)', fontSize: 12, letterSpacing: 1 }}>{badge}</span>}
        </div>
        <nav className="nav">
          {items.map((i) => (
            <Link key={i.href} href={i.href} className={active === i.href ? 'active' : ''}>{i.label}</Link>
          ))}
          <UserButton />
        </nav>
      </div>
    </header>
  );
}
